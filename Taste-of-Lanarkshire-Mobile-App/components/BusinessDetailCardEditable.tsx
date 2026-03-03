import {
  Modal,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
import DateTimePicker from '@react-native-community/datetimepicker';

import { useState, useEffect } from 'react';
import { useForm, Controller, reset } from 'react-hook-form';

import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';

import { auth, db } from "@/config/firebase";
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';

import { useAuth } from '@/contexts/AuthContext';

import RestaurantCard, { Restaurant } from '@/components/RestaurantCard';
import BusinessDetailCard from '@/components/BusinessDetailCard';

import { getStyle, getColors } from '@/constants/styles';

interface BusinessDetailCardForm {
  businessName: string;
  category: string;
  cuisine: string[];
  description: string;
  openingHours: Record<string, any>;
}

const daysOfWeek = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const businessDetailCardSchema = yup.object({
  businessName: yup.string().required('Business name is required'),
  category: yup.string().required('Please select a category'),
  cuisine: yup.array().of(yup.string().required()).min(1, 'Select at least one cuisine type').required('Cuisine is required'),
  description: yup.string().required('Please enter a short description').max(300, 'Max 300 characters'),
  openingHours: yup.object().shape(
    daysOfWeek.reduce((acc, day) => {
      acc[day] = yup.object({
        closed: yup.boolean(),
        open: yup.string().when('closed', {
          is: (val: boolean) => val === false,
          then: (schema) => schema.required('Open time required'),
        }),
        close: yup.string().when('closed', {
          is: (val: boolean) => val === false,
          then: (schema) => schema.required('Close time required')
              .test('after-open', 'Close time must be after open time', function (value) {
                const { open, closed } = this.parent;
                if (closed || !open || !value) return true;
                return value > open;
              }),
        }),
      });
      return acc;
    }, {} as Record<string, any>)
  ),
});

const categoryOptions = [
  { label: 'Restaurant', value: 'restaurant' },
  { label: 'Cafe', value: 'cafe' },
  { label: 'Pub', value: 'pub' },
  { label: 'Bar', value: 'bar' },
  { label: 'Takeaway', value: 'takeaway' },
];

const cuisineOptions = [
  { label: 'Italian', value: 'Italian' },
  { label: 'Pizza', value: 'Pizza' },
  { label: 'Chinese', value: 'Chinese' },
  { label: 'Indian', value: 'Indian' },
  { label: 'American', value: 'American' },
  { label: 'Mexican', value: 'Mexican' },
];

// gets the time for the DateTimePicker
function getTimeAsDate(timeString: string) {
  const [hours, minutes] = timeString.split(':').map(Number);
  const date = new Date();
  date.setHours(hours);
  date.setMinutes(minutes);
  date.setSeconds(0);
  date.setMilliseconds(0);
  return date;
}

/*
 * Parameters
 * ... TODO do this later
*/

export default function BusinessDetailCardEditable({business, visible, toggleVisible}) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = getColors(colorScheme);
  const styles = getStyle(colorScheme);
  const { logOut } = useAuth();
  
  const [ showDetails, updateShowDetails ] = useState(false);
  const toggleShowDetails = () => updateShowDetails(p => !p);
  
  const [showOpenPickerDay, setShowOpenPickerDay] = useState<string | null>(null);
  const [showClosePickerDay, setShowClosePickerDay] = useState<string | null>(null);
  
  const [newCuisine, setNewCuisine] = useState(undefined);
  
  const [currentBusinessName, setCurrentBusinessName] = useState(business.name);
  const [currentCategory, setCurrentCategory] = useState(business.type);
  const [currentCuisine, setCurrentCuisine] = useState(business.businessInfo?.cuisine);
  const [currentDescription, setCurrentDescription] = useState(business.businessInfo?.description);
  const [currentOpeningHours, setCurrentOpeningHours] = useState(business.businessInfo?.openingHours);
  
  function getBusinessDefaults() {
    return {
      businessName: currentBusinessName,
      category: currentCategory,
      cuisine: currentCuisine,
      description: currentDescription,
      openingHours: currentOpeningHours,
    }
  };
  
  const { control, handleSubmit, reset, formState: { errors, isSubmitting }, watch, setValue } = useForm<BusinessDetailCardForm>({
    resolver: yupResolver(businessDetailCardSchema),
      mode: 'onChange',
      reValidateMode: 'onChange',
    defaultValues: getBusinessDefaults(),
  });
  
  useEffect(() => {
    if (currentBusinessName === undefined)
      setCurrentBusinessName(business.name);
      reset(getBusinessDefaults());
    if (currentCategory === undefined)
      setCurrentCategory(business.type);
      reset(getBusinessDefaults());
    if (currentCuisine === undefined)
      setCurrentCuisine(business.businessInfo?.cuisine);
      reset(getBusinessDefaults());
    if (currentDescription === undefined)
      setCurrentDescription(business.businessInfo?.description);
      reset(getBusinessDefaults());
    if (currentOpeningHours === undefined)
      setCurrentOpeningHours(business.businessInfo?.openingHours);
      reset(getBusinessDefaults());
  }, [reset, business, currentBusinessName, currentCategory, currentCuisine, currentDescription]);
  
  const handleLogout = async () => {
    Alert.alert(
      'Cancel setup?',
      'Your setup progress will be lost and you will be signed out.',
      [
        {
          text: 'Continue setup',
          style: 'cancel',
        },
        {
          text: 'Exit setup',
          style: 'destructive',
          onPress: async () => {
            try {
              await logOut();
              router.replace('/');
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };
  
  function makeDocFromFields(newName: string, newType: string, newCuisine: string[], newDescription: string, newOpeningHours: Record<string, any>, business) {
    return {
      ...business,
      name: newName,
      type: newType, 
      businessInfo: {
        ...business.businessInfo,
        cuisine: newCuisine,
        description: newDescription,
        openingHours: newOpeningHours,
      },
    };
  }
  
  const onSubmit = async (formData: BusinessDetailCardForm) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return [];
      const q = query(collection(db, 'businesses'), where('ownerId', '==', currentUser.uid));
      const snapshot = await getDocs(q);
      let docs = snapshot.docs.map(doc => {
        return doc;
      });
      
      setCurrentBusinessName(formData.businessName);
      setCurrentCategory(formData.category);
      setCurrentCuisine(formData.cuisine);
      setCurrentDescription(formData.description);
      setCurrentOpeningHours(formData.openingHours);
      console.log(JSON.stringify(makeDocFromFields(formData.businessName, formData.category, formData.cuisine, formData.description, formData.openingHours, business)));
      await updateDoc(doc(db, 'businesses', docs[0].id), makeDocFromFields(formData.businessName, formData.category, formData.cuisine, formData.description, formData.openingHours, business));
    } catch (error) {
      console.error('Error submitting business:', error);
      Alert.alert('Error', 'There was a problem submitting your business. Please try again.');
    }
  };

  return (
    <Modal
    animationType="slide"
    transparent={true}
    visible={visible}
    style={{margin: 0}}
    >
      <ScrollView style={[{borderRadius: 20}, styles.container]} height='100%' marginBottom='0%' contentContainerStyle={detailStyles.content}>
      
        {!business && (
          <>
          <Text style={styles.text}>Invalid business data...</Text>
          </>
        )}
        {business && (
          <>
            <BusinessDetailCard business={makeDocFromFields(currentBusinessName, currentCategory, currentCuisine, currentDescription, currentOpeningHours, business)} visible={showDetails} toggleVisible={toggleShowDetails}/>
            <View flex='1' flexDirection="row" justifyContent="space-between" alignItems="center">
              <TouchableOpacity style={styles.button} onPress={handleSubmit(onSubmit)}>
                <Text style={styles.text}>Apply</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => reset(getBusinessDefaults())}>
                <Text style={styles.text}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => { toggleShowDetails(); }}>
                <Text style={styles.text}>Preview</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={toggleVisible}>
                <Text style={styles.text}>Close</Text>
              </TouchableOpacity>
            </View>
            <RestaurantCard
              restaurant={{
                id: 'this-shouldnt-be-needed-??',
                name: currentBusinessName || 'Unnamed',
                cuisine: currentCuisine || undefined,
                image: business.media?.photos?.[0] || business.media?.logo || business.image || undefined,
                location: business.location || undefined,
              }}
              onTagPress={(tag) => { toggleShowDetails(); }}
              onPress={() => { toggleShowDetails(); }}
            />
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Name & Type</Text>
              <Controller
                control={control}
                name="businessName"
                render={({ field: { value, onChange, onBlur } }) => (
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Business Name</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Business name"
                      placeholderTextColor="#666"
                      autoCapitalize="none"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                    />
                    {errors.businessName && <Text style={styles.error}>{errors.businessName.message}</Text>}
                  </View>
                )}
              />
              <Controller
                control={control}
                name="category"
                render={({ field: { value, onChange } }) => (
                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Category</Text>
                    <Dropdown
                      data={categoryOptions}
                      labelField="label"
                      valueField="value"
                      value={value}
                      onChange={item => { onChange(item.value) }}
                      placeholder="Select Category"
                      placeholderStyle={{ color: "#666" }}
                      style={styles.input}
                      selectedTextStyle={styles.text}
                      itemContainerStyle={styles.alternate}
                      itemTextStyle={styles.text}
                      activeColor={colors.highlight}

                    />
                    {errors.category && <Text style={styles.error}>{errors.category.message}</Text>}
                  </View>
                )}
              />
            </View>
            
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Cuisines</Text>
              <Controller
                control={control}
                name="cuisine"
                render={({ field: { value, onChange } }) => {

                  const handleAddCuisine = () => {
                    const newItem = newCuisine.trim();

                    if (!newItem) return;

                    const existing = value.map(v => v.toLowerCase());

                    if (existing.includes(newItem.toLowerCase())) {
                      setNewCuisine('');
                      return;
                    }

                    const newValue = [...value, newItem];
                    onChange(newValue);
                    setNewCuisine('');

                  };

                  const allCuisines = value == undefined ? [...cuisineOptions.map(c => c.value)] : [...cuisineOptions.map(c => c.value), ...value.filter(v => !cuisineOptions.map(c => c.value).includes(v))];

                  return (
                    <View style={styles.inputContainer}>
                      <Text style={styles.label}>Cuisine Types</Text>

                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
                        {allCuisines.map((cuisine, index) => {
                          const selected = value?.includes(cuisine);
                          return (
                            <TouchableOpacity
                              key={`${cuisine}-${index}`}
                              onPress={() => {
                                if (selected) {
                                  const newValue = value?.filter(v => v !== cuisine);
                                  onChange(newValue);
                                } else {
                                  const newValue = [...value, cuisine];
                                  onChange(newValue);
                                }
                              }}
                              style={[styles.chunks, {
                                borderColor: selected ? colors.foreground_default : colors.border_input,
                                backgroundColor: selected ? colors.highlight : colors.background_input,
                              }]}
                            >
                              <Text style={styles.text}>{cuisine}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <View style={[styles.inputContainer, { flexDirection: 'row', marginTop: 8, marginRight: 8 }]}>
                        <TextInput
                          style={[styles.input, { flex: 1 }]}
                          placeholder="Add new cuisine type"
                          placeholderTextColor="#666"
                          value={newCuisine}
                          onChangeText={setNewCuisine}
                        />
                        <TouchableOpacity onPress={handleAddCuisine} style={styles.addButton} >
                          <Text style={styles.text}>Add</Text>
                        </TouchableOpacity>
                      </View>

                      {errors.cuisine && <Text style={styles.error}>{errors.cuisine.message}</Text>}
                    </View>
                  );
                }}
              />
            </View>
            
            <View style={styles.card}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Controller
            control={control}
            name="description"
            placeholder="Business description"
            placeholderTextColor="#666"
            render={({ field: { value, onChange, onBlur } }) => (
              <View style={styles.inputContainer}>
              <Text style={styles.label}>Short Description</Text>
              <TextInput
              style={styles.input}
              autoCapitalize="none"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              />
              {errors.description && <Text style={styles.error}>{errors.description.message}</Text>}
              </View>
            )}
            />
            </View>

            <View style={styles.card}>
            <Text style={styles.sectionTitle}>Opening Hours</Text>
            {daysOfWeek.map(day => {
            const dayError = errors.openingHours?.[day];
            const dayValue = watch(`openingHours.${day}`);

            return (
              <View key={day} style={{ marginBottom: 20 }}>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={styles.labelBold}>{day[0].toUpperCase() + day.slice(1)}</Text>
                  <Controller
                    control={control}
                    name={`openingHours.${day}.closed`}
                    render={({ field: { value, onChange } }) => (
                      <TouchableOpacity
                        onPress={() => {
                          const newClosed = !value;
                          onChange(newClosed);
                          if (newClosed) {
                            setValue(`openingHours.${day}.open`, '');
                            setValue(`openingHours.${day}.close`, '');
                          } else {
                            setValue(`openingHours.${day}.open`, '09:00');
                            setValue(`openingHours.${day}.close`, '17:00');
                          }
                        }}
                        style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6,
                          backgroundColor: value ? '#e4b1b1ff' : '#c8f0dc', }}
                      >
                        <Text style={{ textAlign: 'center' }}>{value ? 'Closed' : 'Open'}</Text>
                      </TouchableOpacity>
                    )}
                  />
                </View>

                {/* Time Pickers */}
                {!dayValue?.closed && (
                  <>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                      {/* Open */}
                      <View style={{ flex: 1, marginRight: 4 }}>
                        <Text style={styles.label}>Opens</Text>
                        <TouchableOpacity
                          style={styles.timeInput}
                          onPress={() => { setShowOpenPickerDay(day); setShowClosePickerDay(null); }}
                        >
                          <Text style={styles.text}>{dayValue?.open || 'Select Open'}</Text>
                        </TouchableOpacity>
                        {dayError?.open && <Text style={styles.error}>{dayError.open.message}</Text>}

                      </View>

                      {/* Close */}
                      <View style={{ flex: 1, marginLeft: 4 }}>
                        <Text style={styles.label}>Closes</Text>
                        <TouchableOpacity
                          style={styles.timeInput}
                          onPress={() => { setShowClosePickerDay(day); setShowOpenPickerDay(null); }}
                        >
                          <Text style={styles.text}>{dayValue?.close || 'Select Close'}</Text>
                        </TouchableOpacity>
                        {dayError?.close && <Text style={styles.error}>{dayError.close.message}</Text>}

                      </View>
                    </View>

                    {(showOpenPickerDay === day || showClosePickerDay === day) && (
                      <View style={[{ alignItems: 'center', marginTop: 8 }]}>
                        <DateTimePicker
                          value={getTimeAsDate(showOpenPickerDay === day ? dayValue.open || '09:00' : dayValue.close || '17:00')}
                          mode="time"
                          is24Hour
                          display="default"
                          onChange={(e, selectedTime) => {
                            if (showOpenPickerDay === day) setShowOpenPickerDay(null);
                            if (showClosePickerDay === day) setShowClosePickerDay(null);
                            if (selectedTime) {
                              const formatted = selectedTime.toTimeString().slice(0, 5);
                              if (showOpenPickerDay === day) setValue(`openingHours.${day}.open`, formatted);
                              if (showClosePickerDay === day) setValue(`openingHours.${day}.close`, formatted);
                            }
                          }}
                        />
                      </View>
                    )}
                  </>
                )}
              </View>
            );
          })}
          </View>
            
          </>
        )}
      </ScrollView>
    </Modal>
  );
}

const detailStyles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 18,
    flexGrow: 1,
  },
  closeButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#E8ECF2',
    marginBottom: 8,
  },
  closeButtonText: {
    color: '#1F2933',
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  statusText: {
    marginTop: 12,
    fontSize: 14,
  },
  errorText: {
    fontSize: 15,
    textAlign: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
  },
  section: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F5F7FA',
  },
  sectionLabel: {
    fontSize: 13,
    textTransform: 'uppercase',
    color: '#6B7280',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  sectionValue: {
    fontSize: 15,
    color: '#1F2933',
    marginBottom: 4,
  },
});


