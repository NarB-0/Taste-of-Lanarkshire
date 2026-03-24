import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
} from "react-native";

import { router } from "expo-router";
import { getStyle } from "@/constants/styles";
import { textInputNoSystemAutofill } from "@/constants/textInputAutofill";

import { useBusinessRegistration } from "@/contexts/BusinessRegistrationContext";
import { useForm, Controller } from "react-hook-form";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import React, { useRef, useState } from "react";
import MapView, { Marker } from 'react-native-maps';

/** Same as customer list/map filters + step 1. */
function filterPalette(scheme: string) {
  const dark = scheme === 'dark';
  return {
    primary: dark ? '#BAE6FD' : '#111827',
    primaryText: dark ? '#111827' : '#F9FAFB',
  };
}

interface Step2Form {
  address: string;
  postcode: string;
  phone: string;
  website: string;
  lat: number;
  lng: number;
}

const step2Schema = yup.object({
  address: yup.string().required("Address is required"),
  postcode: yup.string().required("Postcode is required"),
  phone: yup.string().matches(/^[0-9+\s\-()]{10,15}$/, "Enter a valid phone number").required("Phone number is required"),
  website: yup.string().optional().default(""),
  lat: yup.number().required(),
  lng: yup.number().required()
});

const geocode = async (query: string) => {
  if (!query.trim()) return null;

  try {
    const url = `https://nominatim.openstreetmap.org/search?addressdetails=1&q=${encodeURIComponent(
      query
    )}&format=jsonv2&limit=1`;

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'TasteofLanarkshire/1.0 (sh01tasteoflanarkshire@gmail.com)',
        'Accept': 'application/json',
      },
    });
    
    if (!res.ok) {
      console.error('Geocoding failed:', res.status);
      return null;
    }

    const json = await res.json();
    if (json.length > 0) {
      const place = json[0];
      return {
        lat: parseFloat(place.lat),
        lng: parseFloat(place.lon),
        display_name: place.display_name,
        addressDetails: place.address,
      };
    }
  } catch (e) {
    console.error('Geocoding error:', e);
  }
  return null;
};


export default function SetupStep2() {
  const scheme = useColorScheme() ?? "light";
  const styles = getStyle(scheme);
  const filter = filterPalette(scheme);

  const { data, updateData } = useBusinessRegistration();

  const mapRef = useRef<MapView>(null);
  const [findMapError, setFindMapError] = useState('');

  const { control, handleSubmit, formState: { errors, isSubmitting }, setValue, watch,} = useForm<Step2Form>({
    resolver: yupResolver(step2Schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      address: data.address || '',
      postcode: data.postcode || '',
      phone: data.phone || '',
      website: data.website || '',
      lat: data.lat ?? 0,
      lng: data.lng ?? 0,
    },
  });
  const postcode = watch('postcode');
  const lat = watch('lat');
  const lng = watch('lng');

const onFindOnMap = async () => {
  const currentAddress = watch('address').trim();
  const currentPostcode = watch('postcode').trim();

  if (!currentAddress || !currentPostcode) {
    setFindMapError('Please enter both address and postcode before finding on map.');
    return;
  }
  setFindMapError('');

  const result = await geocode(`${currentAddress}, ${currentPostcode}, UK`);
  if (result) {
    setValue('lat', result.lat, { shouldValidate: true });
    setValue('lng', result.lng, { shouldValidate: true });

    mapRef.current?.animateToRegion({
      latitude: result.lat,
      longitude: result.lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  }else{
    setFindMapError('Unable to find location. Check your internet connection or try again later.')
  }
};
  const onNext = (formData: Step2Form) => {
    updateData(formData);
    router.push('/business/setup/step3');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={[styles.title, { color: filter.primary }]}>
            Location & Contact Details
          </Text>
          <View style={styles.form}>

          {/* Address */}
          <Controller
            control={control}
            name="address"
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Address</Text>
                <TextInput
                  {...textInputNoSystemAutofill}
                  style={styles.input}
                  placeholder="Street, city"
                  placeholderTextColor="#666"
                  value={value}
                  onChangeText={onChange}
                />
                {errors.address && (
                  <Text style={styles.error}>{errors.address.message}</Text>
                )}
              </View>
            )}
          />

          {/* Postcode */}
          <Controller
            control={control}
            name="postcode"
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Postcode</Text>
                <TextInput
                  {...textInputNoSystemAutofill}
                  style={styles.input}
                  placeholder="Postcode"
                  placeholderTextColor="#666"
                  value={value}
                  onChangeText={onChange}
                />

                {errors.postcode && (
                  <Text style={styles.error}>{errors.postcode.message}</Text>
                )}


                {/* Find on Map Button */}
                <TouchableOpacity
                  style={[
                    styles.button,
                    { marginTop: 8, backgroundColor: filter.primary },
                  ]}
                  onPress={onFindOnMap}
                >
                  <Text style={[styles.buttonText, { color: filter.primaryText }]}>
                    Find on Map
                  </Text>
                </TouchableOpacity>
                {findMapError ? <Text style={styles.error}>{findMapError}</Text> : null}
              </View>
            )}
          />

          {/* Map */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Pin your location</Text>
            <View
              style={{
                borderRadius: 12,
                borderWidth: 1,
                borderColor: filter.primary,
                overflow: 'hidden',
              }}
            >
            <MapView
              ref={mapRef}
              style={{ height: 250 }}
              initialRegion={{
                latitude: lat,
                longitude: lng,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              onPress={(e) => {
                setValue('lat', e.nativeEvent.coordinate.latitude, {
                  shouldValidate: true,
                });
                setValue('lng', e.nativeEvent.coordinate.longitude, {
                  shouldValidate: true,
                });
              }}
            >
              <Marker
                coordinate={{ latitude: lat, longitude: lng }}
                draggable
                onDragEnd={(e) => {
                  setValue('lat', e.nativeEvent.coordinate.latitude);
                  setValue('lng', e.nativeEvent.coordinate.longitude);
                }}
              />
            </MapView>
            </View>
          </View>

          {/* Phone number */}
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange, onBlur } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Phone</Text>
                <TextInput
                  {...textInputNoSystemAutofill}
                  style={styles.input}
                  placeholder="Phone number"
                  placeholderTextColor="#666"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
                {errors.phone && (
                  <Text style={styles.error}>{errors.phone.message}</Text>
                )}
              </View>
            )}
          />

          {/* Website (Optional) */}
          <Controller
            control={control}
            name="website"
            render={({ field: { value, onChange, onBlur } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Website</Text>
                <TextInput
                  {...textInputNoSystemAutofill}
                  style={styles.input}
                  placeholder="yourwebsite.com"
                  placeholderTextColor="#666"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  autoCapitalize="none"
                />
              </View>
            )}
          />

          {/* Next Button */}
          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: filter.primary },
              isSubmitting && styles.buttonDisabled,
            ]}
            onPress={handleSubmit(onNext)}
            disabled={isSubmitting}
          >
            <Text style={[styles.buttonText, { color: filter.primaryText }]}>
              {isSubmitting ? 'Loading...' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}