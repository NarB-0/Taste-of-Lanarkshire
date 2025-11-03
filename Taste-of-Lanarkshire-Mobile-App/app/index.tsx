import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { styles } from '@/constants/styles';

export default function HomeScreen() {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Index</Text>
            <Link href="/home" style={styles.button}>Customer</Link>
            <Link href="/analytics" style={styles.button}>Business</Link>
        </View>
    );
}
