/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Text, TextInput, useColorScheme, View, TouchableOpacity, Alert, Image } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getStyle } from '@/constants/styles';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';

export default function ProfileScreen() {
  const { user, logOut } = useAuth();
  const styles = getStyle(useColorScheme() ?? 'light');

  const [ userData, updateUserData ] = useState([]);
  const [ email, updateEmail ] = useState('');
  const [ displayName, updateDisplayName ] = useState('');
  const [ profileImage, updateProfileImage ] = useState(null);

  const getUserData = async () => {
    if (!user) return []; // Maybe this should throw an error instead
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const email = userDoc.data().email || '';
    const displayName = userDoc.data().displayName || '';
    const profileImage = userDoc.data().profileImage || null;
    return {
      email: email,
      displayName: displayName,
      profileImage: profileImage,
    };
  }

  useEffect(() => {
    getUserData()
    .then(data => {
      updateUserData(data);
      updateEmail(data.email);
      updateDisplayName(data.displayName);
      updateProfileImage(data.profileImage);
    })
    .catch(error => {
      console.error("error");
    });
  }, [])

  const handleUpdate = async () => {
    console.log("Display Name:", displayName, "| Email:", email);
    console.warn("Profile update method not implemented, database unchanged")
  }


  return (
    <View style={styles.container}>
      <Ionicons name="chevron-back" size={35} color="white" onPress={() => {router.back();}} />
      <Text style={styles.text}>My Profile</Text>
      
      <View style={[profileStyles.field, {borderBottomWidth: 1,borderColor: "grey", }]}>
        <Image source={require('@/assets/images/react-logo.png')} style={{width: 60, height: 60, resizeMode: 'contain'}}/>
      </View>


      <View style={[profileStyles.field, {flexDirection: 'row', justifyContent: 'space-between', }]}>
        <Text style={styles.text}>Name</Text>
        <TextInput
          style={[styles.text, {paddingTop: 0, paddingBottom: 0}]}
          placeholder={displayName}
          placeholderTextColor="#fff" //TODO make this work for lightmode as well
          value={displayName}
          onChangeText={updateDisplayName}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <View style={[profileStyles.field, {borderTopWidth: 1, borderBottomWidth: 1, borderColor: "grey", flexDirection: 'row', justifyContent: 'space-between', }]}>
        <Text style={styles.text}>Email</Text>
        <TextInput
          style={[styles.text, {paddingTop: 0, paddingBottom: 0}]}
          placeholder={email}
          placeholderTextColor="#fff" //TODO make this work for lightmode as well
          value={email}
          onChangeText={updateEmail}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>
      

      <View style={[{alignSelf: 'center', alignItems: 'center', width: '40%', marginBottom: 50}]}>
        <TouchableOpacity
          style={[styles.button]}
          onPress={handleUpdate}
        >
          <Text style={[styles.buttonText, {textAlign: 'center'}]}>Save Changes</Text>
        </TouchableOpacity>
      </View>

      <View style={[profileStyles.field]}>
        <Text style={styles.text}>User ID: {user.uid}</Text>
      </View>
      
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
    paddingTop: 5,
    paddingBottom: 5,
  },
});
