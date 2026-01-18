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
  const styles = getStyle(useColorScheme());

  const [ userData, updateUserData ] = useState([]);

  const getUserData = async () => {
    if (!user) return []; // Maybe this should throw an error instead
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const email = userDoc.data().email || [];
    const displayName = userDoc.data().displayName || [];
    const profileImage = userDoc.data().profileImage || [];
    return {
      email: email,
      displayName: displayName,
      profileImage: profileImage,
    };
  }

  useEffect(() => {
    getUserData()
    .then(data => updateUserData(data))
    .catch(error => {
      console.error("error");
    });
  }, [])


  return (
    <View style={styles.container}>
      <Ionicons name="chevron-back" size={35} color="white" onPress={() => {router.back();}} />
      <Text style={styles.text}>My Profile</Text>
      
      <View style={[profileStyles.field, {borderBottomWidth: 1,borderColor: "grey", }]}>
        <Image source={require('@/assets/images/react-logo.png')} style={{width: 60, height: 60, resizeMode: 'contain'}}/>
      </View>


      <View style={[profileStyles.field, {flexDirection: 'row', justifyContent: 'space-between', }]}>
        <Text style={styles.text}>Name</Text>
        <Text style={styles.text}>{userData.displayName}</Text>
      </View>

      <View style={[profileStyles.field, {borderTopWidth: 1, borderBottomWidth: 1, borderColor: "grey", flexDirection: 'row', justifyContent: 'space-between', }]}>
        <Text style={styles.text}>Email</Text>
        <Text style={styles.text}>{userData.email}</Text>
      </View>
      

      <View style={[profileStyles.field]}>
        <Text></Text>
      </View>

      <View style={[styles.alternate, profileStyles.bubble, styles.button, {alignItems: 'center', width: '40%', padding: 10, margin: 0, marginBottom: 50}]}>
        <Text style={[styles.text, {fontSize: 16}]}>Save Changes</Text>
      </View>
      

      {user && (
        <View style={[profileStyles.userInfo, styles.alternate]}>
          <Text style={[styles.text, { marginTop: 20, fontSize: 18, fontWeight: 'bold' }]}>
            User Information
          </Text>
          <Text style={[styles.text, { marginTop: 10 }]}>
            Email: {userData.email}
          </Text>
          <Text style={[styles.text, { marginTop: 10 }]}>
            Name: {userData.displayName ?? "Your Name"}
          </Text>
          <Text style={[styles.text, { marginTop: 5 }]}>
            User ID: {user.uid.substring(0, 20)}...
          </Text>
        </View>
      )}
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
