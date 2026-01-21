import { useColorScheme, View, Text, ActivityIndicator, Alert } from 'react-native';
import { getColors, getStyle } from '@/constants/styles';
import { Link, router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

//parameters: "text" to be displayed in title
export const LoadingScreen = (parameters) => {

  const scheme = useColorScheme() ?? 'dark'
  const styles = getStyle(scheme);
  const color = getColors(scheme);
  
  const { logOut } = useAuth();

  const handleLogout = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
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

  return <View style={styles.container}>
          <View style={{marginTop: 50, alignItems: 'center'}}>
            <Text style={styles.title}>{parameters.text}</Text>
            <ActivityIndicator size='large' color={color.foreground_button} style={{marginVertical: 40, transform: [{ scale: 2 }]}}/>
          </View>
          
          <View style={[{alignSelf: 'center', alignItems: 'center', width: '40%'}]}>
  
            <Text style={styles.text}>Stuck?</Text>
            <Link href="/" style={styles.button} onPress={handleLogout} >
              <Text style={styles.link}>Sign Out</Text>
            </Link>
          </View>
        </View>
};