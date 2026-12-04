import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

import TabNavigator from './src/navigation/TabNavigator';
import SubjectDetailScreen from './src/screens/SubjectDetailScreen';
import AddSubjectScreen from './src/screens/AddSubjectScreen';
import AuthScreen from './src/screens/AuthScreen';
import SplashScreen from './components/SplashScreen';
import { navigationRef } from './src/navigationRef';

const API_BASE_URL = 'http://localhost:5000';

const Stack = createNativeStackNavigator();

export default function App() {
  const [initialRoute, setInitialRoute] = useState<'Auth' | 'MainTabs' | null>(null);
  const [splashDone, setSplashDone] = useState(false);

  const finishSplash = useCallback(() => setSplashDone(true), []);

  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem('userToken');
        if (!token) {
          setInitialRoute('Auth');
          return;
        }
        try {
          const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.status === 401) {
            await AsyncStorage.removeItem('userToken');
            setInitialRoute('Auth');
            return;
          }
        } catch (e) {
          // server off: login e thakche dhore nei
        }
        setInitialRoute('MainTabs');
      } catch (e) {
        setInitialRoute('Auth');
      }
    })();
  }, []);

  if (!splashDone) {
    return <SplashScreen onFinish={finishSplash} />;
  }

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerStyle: { backgroundColor: '#0F172A' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
        <Stack.Screen name="MainTabs" component={TabNavigator} options={{ headerShown: false }} />
        <Stack.Screen name="SubjectDetail" component={SubjectDetailScreen} options={{ title: 'Subject Details' }} />
        <Stack.Screen name="AddSubject" component={AddSubjectScreen} options={{ title: 'Add Subject' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}