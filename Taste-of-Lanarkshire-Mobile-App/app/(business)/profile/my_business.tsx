/**
 * business profile screen
 * 
 * Shows business profile information
 */

import { StyleSheet, Text, TextInput, useColorScheme, View, TouchableOpacity, Alert, Image, TouchableHighlight } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getColors, getStyle } from '@/constants/styles';
import { textInputEmailFieldProps, textInputNoSystemAutofill } from '@/constants/textInputAutofill';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  query,
  where,
  documentId,
  getDoc,
} from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
import * as ImagePicker from 'expo-image-picker';

import { useForm, Controller } from 'react-hook-form';

import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';

const shortenText = (text, len) => {
  return (text != null) ? (text.substring(0,len)+(text.length > len ? "..." : "")) : "";
}


export default function BusinessProfileScreen() {
  const { user } = useAuth();
  const styles = getStyle(useColorScheme() ?? 'light');
  const color = getColors(useColorScheme() ?? 'light');

  const [ email, updateEmail ] = useState('');
  const [ displayName, updateDisplayName ] = useState('');
  const [ profileImage, updateProfileImage ] = useState('');
  const [ origProfileImg, updateOrigProfileImage ] = useState('');

  const pickImage = async () => {
    // No permissions request is necessary for launching the image library.
    // Manually request permissions for videos on iOS when `allowsEditing` is set to `false`
    // and `videoExportPreset` is `'Passthrough'` (the default), ideally before launching the picker
    // so the app users aren't surprised by a system dialog after picking a video.
    // See "Invoke permissions for videos" sub section for more details.
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Permission to access the media library is required.');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    console.log(result);

    if (!result.canceled) {
      updateProfileImage(result.assets[0].uri);
    }
  };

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


  const getUserData = async () => {
    if (!user) return []; // Maybe this should throw an error instead
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const email = userDoc.data().email || '';
    const displayName = userDoc.data().displayName || '';
    const profileImage = userDoc.data().profileImage || '';
    return {
      email: email,
      displayName: displayName,
      profileImage: profileImage,
    };
  }

  useEffect(() => {
    getUserData()
    .then(data => {
      updateEmail(data.email);
      updateDisplayName(data.displayName);
      updateProfileImage(data.profileImage);
      updateOrigProfileImage(data.profileImage);
    })
    .catch(error => {
      console.error(error);
    });
  }, [])

  interface BusinessOwnerProfileForm {
    displayName: string;
    email: string;
  }
  const businessOwnerProfileSchema = yup.object({
    displayName: yup.string().required('Name is required'),
    email: yup.string().required('Email is required'),
  });
  
  const { control, handleSubmit, formState: { errors, isSubmitting }, watch, setValue, reset } = useForm<BusinessOwnerProfileForm>({
    resolver: yupResolver(businessOwnerProfileSchema),
      mode: 'onChange',
      reValidateMode: 'onChange',
    defaultValues: {
      displayName: displayName,
      email: email,
    },
  });

  useEffect(() => {
    if (displayName) {
      setValue("displayName", displayName);
    }
  }, [displayName])

  useEffect(() => {
    if (email) {
      setValue("email", email);
    }
  }, [email])

  function onClear() {
    updateProfileImage('');
    
    Alert.alert('Image Cleared', 'Press cancel to undo change');
  }

  function onCancel() {
    reset({
      displayName: displayName,
      email: email,
    });
    updateProfileImage(origProfileImg);
    
    Alert.alert('Fields Reset');
  }

  const onSubmit = async (formData: BusinessOwnerProfileForm) => {
    try {
      if (
        formData.displayName == displayName &&
        formData.email == email &&
        origProfileImg == profileImage
      ){
        Alert.alert('New Info Matches Old', 'Your Profile information has not been updated');
        return;
      }

      if (!user) return [];
      const q = query(collection(db, 'users'), where(documentId(), '==', user.uid));
      const snapshot = await getDocs(q);
      let docs = snapshot.docs.map(doc => {
        return doc;
      });
      
      await updateDoc(doc(db, 'users', docs[0].id), {
        displayName: formData.displayName,
        email: formData.email,
      });

      if (origProfileImg != profileImage) {
        let URL = await uploadToCloudinary(profileImage);
        await updateDoc(doc(db, 'users', docs[0].id), {
          profileImage: URL,
        });
      }
      

      updateDisplayName(formData.displayName);
      updateEmail(formData.email);

      Alert.alert('Info Updated', 'Your profile information has been updated');
    } catch (error) {
      console.error('Error submitting data:', error);
      Alert.alert('Error', 'There was a problem submitting your data. Please try again');
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };
  
  return (
    <View style={styles.container}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
        <TouchableOpacity onPress={handleBack} style={{ padding: 6, borderRadius: 12 }}>
          <Ionicons name="arrow-back" size={24} color={color.foreground_default} />
        </TouchableOpacity>
        <Text style={{ fontSize: 28, fontWeight: '700', marginLeft: 12, color: color.foreground_default }}>
          Profile
        </Text>
      </View>

      <View style={[profileStyles.field, {borderBottomWidth: 1,borderColor: "grey", }]}>

        <View style={[{flexDirection: 'row', alignContent: 'space-evenly', maxWidth: 200}]}>
          <TouchableHighlight
            onPress={() => pickImage()}
            style={profileStyles.circle}
            activeOpacity={0.6}
            underlayColor={color.highlight} 
          >
            <View>
              {profileImage ? <Image source={{ uri: profileImage }} style={profileStyles.circle} /> : <View style={[ profileStyles.circle, { backgroundColor: color.background_alternate, borderColor: color.highlight, borderWidth: 1 }]}></View>}
              <Ionicons name="create-outline" size={16} style={[{position: 'absolute', top: 42, left:42, color: color.foreground_default}]}/>
            </View>
          </TouchableHighlight>
          <View style={{alignSelf: 'center', marginLeft: 10}}>
            <Text style={[styles.text, {marginBottom: 3}]}>{shortenText(displayName, 20)}</Text>
            <Text style={[styles.text, {marginTop: 3}]}>{shortenText(email, 20)}</Text>
          </View>
          <View style={{alignSelf: 'center', marginLeft: 10}}>
            <TouchableOpacity
              style={[{maxWidth: 70}, styles.button]}
              onPress={onClear}
            >
              <Text style={[styles.buttonText, {textAlign: 'center', fontSize: 11}]}>Clear Image</Text>
            </TouchableOpacity>
          </View>
        </View>

      </View>


      <Controller
        control={control}
        name="displayName"
        render={({ field: { value, onChange, onBlur } }) => (
          <View style={[profileStyles.field, {flexDirection: 'row', justifyContent: 'space-between', }]}>
            <Text style={styles.text}>Name</Text>
            {errors.displayName && <Text style={styles.error}>{errors.displayName.message}</Text>}
            <TextInput
              {...textInputNoSystemAutofill}
              style={[styles.text, {paddingTop: 0, paddingBottom: 0, minWidth: 50}]}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        )}
      />

      <Controller
        control={control}
        name="email"
        render={({ field: { value, onChange, onBlur } }) => (
          <View style={[profileStyles.field, {borderTopWidth: 1, borderBottomWidth: 1, borderColor: "grey", flexDirection: 'row', justifyContent: 'space-between', }]}>
            <Text style={styles.text}>Email</Text>
            {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}
            <TextInput
              {...textInputEmailFieldProps}
              style={[styles.text, {paddingTop: 0, paddingBottom: 0, minWidth: 50}]}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
          </View>
        )}
      />
      

      <View style={{flexDirection: 'row', justifyContent: 'space-evenly',}}>
        <View style={[{alignSelf: 'center', alignItems: 'center', width: '40%', marginBottom: 50}]}>
          <TouchableOpacity
            style={[styles.button]}
            onPress={onCancel}
          >
            <Text style={[styles.buttonText, {textAlign: 'center'}]}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <View style={[{alignSelf: 'center', alignItems: 'center', width: '40%', marginBottom: 50}]}>
          <TouchableOpacity
            style={[styles.button]}
            onPress={handleSubmit((formData: BusinessOwnerProfileForm) => {
              Alert.alert('Are You Sure?', 'Your profile information will be updated', [
                {
                  text: 'Cancel',
                  style: 'cancel',
                },
                {
                  text: 'Proceed',
                  onPress: () => {onSubmit(formData)},
                  style: 'default',
                },
              ]);
            })}
          >
            <Text style={[styles.buttonText, {textAlign: 'center'}]}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      </View>

      {user && <View style={[profileStyles.field]}>
        <Text style={styles.text}>User ID: {user.uid}</Text>
      </View>}
      
    </View>
  );
}

const profileStyles = StyleSheet.create({
  userInfo: {
    marginTop: 30,
    padding: 20,
    borderRadius: 8,
    width: '90%',
  },
  bubble: {
    margin: 15,
    padding: 20,
    borderRadius: 8,
    width: '90%',
    alignSelf: 'center',
  },
  field: {
    width: '85%',
    alignSelf: 'center',
    paddingTop: 15,
    paddingBottom: 15,
  },
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
  }
});
