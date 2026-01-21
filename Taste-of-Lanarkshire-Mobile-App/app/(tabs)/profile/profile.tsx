/**
 * Customer Profile Screen
 * 
 * Shows user profile information and allows logout.
 */

import { StyleSheet, Text, TextInput, useColorScheme, View, TouchableOpacity, Alert, Image, TouchableHighlight } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getColors, getStyle } from '@/constants/styles';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
import * as ImagePicker from 'expo-image-picker';


export default function ProfileScreen() {
  const { user } = useAuth();
  const styles = getStyle(useColorScheme() ?? 'light');
  const color = getColors(useColorScheme() ?? 'light');

  const [ userData, updateUserData ] = useState([]);
  const [ email, updateEmail ] = useState('');
  const [ displayName, updateDisplayName ] = useState('');
  const [ profileImage, updateProfileImage ] = useState(null);

  const [image, setImage] = useState<string | null>(null);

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
      setImage(result.assets[0].uri);
    }
  };

  const shortenText = (text, len) => {
    return (text != null) ? (text.substring(0,len)+(text.length > len ? "..." : "")) : "";
  }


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
      
      <View style={[profileStyles.field, {borderBottomWidth: 1,borderColor: "grey", }]}>

        <View style={[styles.inputContainer, {flexDirection: 'row', alignContent: 'space-evenly', maxWidth: 200}]}>
          <TouchableHighlight
            onPress={() => pickImage()}
            style={profileStyles.circle}
            activeOpacity={0.6}
            underlayColor={color.highlight} 
          >
            <View>
              {image ? <Image source={{ uri: image }} style={profileStyles.circle} /> : <View style={[ profileStyles.circle, { backgroundColor: color.background_alternate, borderColor: color.highlight, borderWidth: 1 }]}></View>}
              <Ionicons name="create-outline" size={16} style={[{position: 'absolute', top: 42, left:42, color: color.foreground_default}]}/>
            </View>
          </TouchableHighlight>
          <View style={{alignSelf: 'center', marginLeft: 10}}>
            <Text style={[styles.text, {marginBottom: 3}]}>{shortenText(userData.displayName, 20)}</Text>
            <Text style={[styles.text, {marginTop: 3}]}>{shortenText(userData.email, 20)}</Text>
          </View>
        </View>

      </View>



      <View style={[profileStyles.field, {flexDirection: 'row', justifyContent: 'space-between', }]}>
        <Text style={styles.text}>Name</Text>
        <TextInput
          style={[styles.text, {paddingTop: 0, paddingBottom: 0, minWidth: 50}]}
          placeholder={displayName}
          placeholderTextColor={color.foreground_default}
          value={displayName}
          onChangeText={updateDisplayName}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <View style={[profileStyles.field, {borderTopWidth: 1, borderBottomWidth: 1, borderColor: "grey", flexDirection: 'row', justifyContent: 'space-between', }]}>
        <Text style={styles.text}>Email</Text>
        <TextInput
          style={[styles.text, {paddingTop: 0, paddingBottom: 0, minWidth: 50}]}
          placeholder={email}
          placeholderTextColor={color.foreground_default}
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
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
  }
});
