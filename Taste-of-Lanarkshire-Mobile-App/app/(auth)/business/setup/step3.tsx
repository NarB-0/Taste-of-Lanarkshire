import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  Image,
  Alert,
} from 'react-native';

import { router } from 'expo-router';
import { getStyle } from '@/constants/styles';

import { useForm, Controller } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { useBusinessRegistration } from '@/contexts/BusinessRegistrationContext';
import * as ImagePicker from "expo-image-picker";
import { useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';

/** Same as customer list/map filters + home primary pair. */
function filterPalette(scheme: string) {
  const dark = scheme === 'dark';
  return {
    primary: dark ? '#BAE6FD' : '#111827',
    primaryText: dark ? '#111827' : '#F9FAFB',
    secondary: dark ? '#E0F2FE' : '#DBEAFE',
  };
}

interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

interface Step3Form {
  openingHours: Record<string, DayHours>;
  priceRange: string;
  logo: string ;
  coverImage: string;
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
const priceOptions = ['£', '££', '£££'];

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

const step3Schema = yup.object({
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
  priceRange: yup.string().required('Please select a price range'),
  logo: yup.string().required('Logo is required'),
  coverImage: yup.string().required('Cover image is required'),
});

export default function SetupStep3() {
  const scheme = useColorScheme() ?? 'light';
  const styles = getStyle(scheme);
  const filter = filterPalette(scheme);
  const { data, submitBusiness } = useBusinessRegistration();

  const [logoImage, setLogoImage] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [showOpenPickerDay, setShowOpenPickerDay] = useState<string | null>(null);
  const [showClosePickerDay, setShowClosePickerDay] = useState<string | null>(null);


  const { control, handleSubmit, watch, formState: { errors, isSubmitting }, setValue } = useForm<Step3Form>({
    resolver: yupResolver(step3Schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      openingHours: daysOfWeek.reduce((acc, day) => {
        acc[day] = data.openingHours?.[day] || { open: '', close: '', closed: true };
        return acc;
      }, {} as Record<string, DayHours>),
      priceRange: data.priceRange || '',
      logo: data.logo || '',
      coverImage: data.coverImage ||  '',
    },
  });

  const onSubmit = async (formData: Step3Form) => {
    try {
      const logoUrl = await uploadToCloudinary(formData.logo);
      const coverUrl = await uploadToCloudinary(formData.coverImage);
      if (!logoUrl || !coverUrl){
        throw new Error('Image upload failed');
      }

      const businessId = await submitBusiness({
        ...data,
        openingHours: formData.openingHours,
        priceRange: formData.priceRange,
        logo: logoUrl,
        coverImage: coverUrl,
      });

      console.log('Business submitted with ID:', businessId);
      router.dismissAll()
      router.replace('/(business)/business_home');
    } catch (error) {
      console.error('Error submitting business:', error);
      Alert.alert('Error', 'There was a problem submitting your business. Please try again.');
    }
  };

  const pickImage = async (field: 'logo' | 'coverImage') => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Permission to access the media library is required.');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images',],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      if (field === 'logo') setLogoImage(uri);
      else setCoverImage(uri);
      setValue(field, uri, { shouldValidate: true });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <Text style={[styles.title, { color: filter.primary }]}>Opening Hours & Media</Text>
          <View style={styles.form}>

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
                {!dayValue.closed && (
                  <>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                      {/* Open */}
                      <View style={{ flex: 1, marginRight: 4 }}>
                        <Text style={styles.label}>Opens</Text>
                        <TouchableOpacity
                          style={styles.timeInput}
                          onPress={() => { setShowOpenPickerDay(day); setShowClosePickerDay(null); }}
                        >
                          <Text style={styles.text}>{dayValue.open || 'Select Open'}</Text>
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
                          <Text style={styles.text}>{dayValue.close || 'Select Close'}</Text>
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

          {/* Price */}
          <Controller
            control={control}
            name="priceRange"
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Price Range</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                  {priceOptions.map(option => (
                    <TouchableOpacity
                      key={option}
                      onPress={() => onChange(option)}
                      style={[
                        styles.priceInput,
                        {
                          borderColor: filter.primary,
                          borderWidth: value === option ? 2 : 1,
                          backgroundColor:
                            value === option ? filter.primary : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontWeight: value === option ? 'bold' : 'normal',
                          fontSize: 16,
                          color:
                            value === option ? filter.primaryText : filter.primary,
                        }}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {errors.priceRange && <Text style={styles.error}>{errors.priceRange.message}</Text>}
              </View>
            )}
          />

          {/* Logo */}
          <Controller
            control={control}
            name="logo"
            render={({ field: { value } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Logo</Text>
                <TouchableOpacity
                  onPress={() => pickImage('logo')}
                  style={[
                    styles.pictureInput,
                    { width: 145, alignSelf: 'center', borderColor: filter.primary },
                  ]}
                >
                  {logoImage ? <Image source={{ uri: logoImage }} style={{ width: 145, height: 145, borderRadius: 8 }} /> : <Text style={styles.text} >Upload Logo</Text>}
                </TouchableOpacity>
                {errors.logo && <Text style={styles.error}>{errors.logo.message}</Text>}
              </View>
            )}
          />

          {/* Cover Image */}
          <Controller
            control={control}
            name="coverImage"
            render={({ field: { value } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Cover Image</Text>
                <TouchableOpacity
                  onPress={() => pickImage('coverImage')}
                  style={[styles.pictureInput, { borderColor: filter.primary }]}
                >
                  {coverImage ? <Image source={{ uri: coverImage }} style={{ width: '100%', height: 150, borderRadius: 8 }} resizeMode="cover" /> : <Text style={styles.text}>Upload Cover Image</Text>}
                </TouchableOpacity>
                {errors.coverImage && <Text style={styles.error}>{errors.coverImage.message}</Text>}
              </View>
            )}
          />

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: filter.primary },
              isSubmitting && styles.buttonDisabled,
            ]}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={filter.primaryText} />
            ) : (
              <Text style={[styles.buttonText, { color: filter.primaryText }]}>Submit</Text>
            )}
          </TouchableOpacity>

        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>

  );
}

async function uploadToCloudinary(image: string) {
    if (!image) return null;

    try {
      const data = new FormData();
      data.append("file", {
        uri: image,
        type: "image/jpeg",
        name: "upload.jpg",
      } as any);
      data.append("upload_preset", "TateofLanarkshire-image");
      data.append("cloud_name", "dlizjqtu6");

      const res = await fetch(
        "https://api.cloudinary.com/v1_1/dlizjqtu6/image/upload",
        { method: "POST", body: data }
      );

      const result = await res.json();
      console.log("Upload success");
      return result.secure_url;

    } catch (err) {
      console.error(err);
      Alert.alert("Image Upload failed"); 
      return null;
    } 
  };
