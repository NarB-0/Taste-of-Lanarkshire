import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  Alert,
} from 'react-native';

import { Dropdown } from 'react-native-element-dropdown';
import { router } from "expo-router";
import { getStyle } from '@/constants/styles';
import { textInputNoSystemAutofill } from '@/constants/textInputAutofill';
import { useBusinessRegistration } from '@/contexts/BusinessRegistrationContext';
import { useForm, Controller } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useState } from 'react';

/** Same as customer list/map filters + home primary pair. */
function filterPalette(scheme: string) {
  const dark = scheme === 'dark';
  return {
    primary: dark ? '#BAE6FD' : '#111827',
    primaryText: dark ? '#111827' : '#F9FAFB',
    secondary: dark ? '#E0F2FE' : '#DBEAFE',
  };
}

interface Step1Form {
  businessName: string;
  category: string;
  cuisine: string[];
  description: string;
}
const step1Schema = yup.object({
  businessName: yup.string().required('Business name is required'),
  category: yup.string().required('Please select a category'),
  cuisine: yup.array().of(yup.string().required()).min(1, 'Select at least one cuisine type').required('Cuisine is required'),
  description: yup.string().required('Please enter a short description').max(300, 'Max 300 characters'),
});
const categoryOptions = [
  { label: 'Restaurant', value: 'restaurant' },
  { label: 'Cafe', value: 'cafe' },
  { label: 'Coffee shop', value: 'coffee_shop' },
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

export default function SetupStep1() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const filter = filterPalette(scheme);
  const { logOut } = useAuth();

  const [newCuisine, setNewCuisine] = useState('');
  const { data, updateData } = useBusinessRegistration();

  const { control, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm<Step1Form>({
    resolver: yupResolver(step1Schema),
      mode: 'onChange',
      reValidateMode: 'onChange',
    defaultValues: {
      businessName: data.businessName || '',
      category: data.category || '',
      cuisine: data.cuisine ?? [],
      description: data.description || '',
    },
  });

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
  

  const onNext = (formData: Step1Form) => {
    updateData(formData);
    router.push('/business/setup/step2');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <Text style={[styles.title, { color: filter.primary }]}>Basic Info</Text>
          <View style={styles.form}>

          {/* Business Name */}
          <Controller
            control={control}
            name="businessName"
            render={({ field: { value, onChange, onBlur } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Business Name</Text>
                <TextInput
                  {...textInputNoSystemAutofill}
                  style={styles.input}
                  placeholder="Enter Business Name"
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

          {/* Category Dropdown */}
          <Controller
            control={control}
            name="category"
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Category</Text>
                <Dropdown
                  testID='category-dropdown'
                  data={categoryOptions}
                  labelField="label"
                  valueField="value"
                  value={value}
                  onChange={item => onChange(item.value)}
                  placeholder="Select Category"
                  placeholderStyle={{ color: scheme === 'dark' ? '#888' : '#666' }}
                  style={styles.input}
                  selectedTextStyle={styles.text}
                  itemContainerStyle={{ backgroundColor: scheme === 'dark' ? '#333' : '#fff' }}
                  itemTextStyle={{
                    color: scheme === 'dark' ? '#fff' : '#333',
                    fontSize: 16,
                  }}
                  activeColor={filter.secondary}
                />
                {errors.category && <Text style={styles.error}>{errors.category.message}</Text>}
              </View>
            )}
          />

          {/* Cuisine Multi-select + Add new */}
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

                onChange([...value, newItem]);
                setNewCuisine('');

              };

              const allCuisines = [...cuisineOptions.map(c => c.value), ...value.filter(v => !cuisineOptions.map(c => c.value).includes(v))];

              return (
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>Cuisine Types</Text>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, justifyContent: 'center' }}>
                    {allCuisines.map((cuisine, index) => {
                      const selected = value.includes(cuisine);
                      return (
                        <TouchableOpacity
                          key={`${cuisine}-${index}`}
                          onPress={() => {
                            if (selected) {
                              onChange(value.filter(v => v !== cuisine));
                            } else {
                              onChange([...value, cuisine]);
                            }
                          }}
                          style={[
                            styles.chunks,
                            {
                              borderRadius: 16,
                              borderColor: filter.primary,
                              backgroundColor: 'transparent',
                            },
                            selected && {
                              backgroundColor: filter.primary,
                              borderColor: filter.primary,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              color: selected ? filter.primaryText : filter.primary,
                            }}
                          >
                            {cuisine}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={[styles.inputContainer, { flexDirection: 'row', marginTop: 8, marginRight: 8 }]}>
                    <TextInput
                      {...textInputNoSystemAutofill}
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Add new cuisine type"
                      placeholderTextColor="#666"
                      value={newCuisine}
                      onChangeText={setNewCuisine}
                    />
                    <TouchableOpacity
                      onPress={handleAddCuisine}
                      style={[
                        styles.addButton,
                        {
                          backgroundColor: 'transparent',
                          borderColor: filter.primary,
                        },
                      ]}
                    >
                      <Text style={{ color: filter.primary, fontWeight: '600' }}>Add</Text>
                    </TouchableOpacity>
                  </View>

                  {errors.cuisine && <Text style={styles.error}>{errors.cuisine.message}</Text>}
                </View>
              );
            }}
          />

          {/* Short Description */}
          <Controller
            control={control}
            name="description"
            render={({ field: { value, onChange, onBlur } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Short Description</Text>
                <TextInput
                  {...textInputNoSystemAutofill}
                  multiline
                  style={styles.inputbox}
                  placeholder="Enter Short Description"
                  placeholderTextColor="#666"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
                {errors.description && <Text style={styles.error}>{errors.description.message}</Text>}
              </View>
            )}
          />

          <View style={{ flexDirection: 'row', gap: 12 }}>

          {/* Cancel Button */}
          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#981717ff',  flex: 1 }]}
            onPress={handleLogout}
            disabled={isSubmitting}
          >
            <Text style={[styles.buttonText, { color: '#fff' }]}>
              Cancel
            </Text>
          </TouchableOpacity>
          
          {/* Next Button */}
          <TouchableOpacity
            style={[
              styles.button,
              { flex: 1, backgroundColor: filter.primary },
              isSubmitting && styles.buttonDisabled,
            ]}
            onPress={handleSubmit(onNext)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={filter.primaryText} />
            ) : (
              <Text style={[styles.buttonText, { color: filter.primaryText }]}>Next</Text>
            )}
          </TouchableOpacity>
          </View>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}