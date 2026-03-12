import 'react-native-gesture-handler';
import { useState, useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppState } from 'react-native';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import CustomerDashboard from './src/screens/CustomerDashboard';
import RiderDashboard from './src/screens/RiderDashboard';
import AdminDashboardSimple from './src/screens/AdminDashboardSimple';
import VehicleForm from './src/screens/VehicleForm';
import BookingsTable from './src/screens/BookingsTable';
import BookingScreen from './src/screens/BookingScreen';
import CustomerLocationScreen from './src/screens/CustomerLocationScreen';
import api from './src/services/api';

const Stack = createStackNavigator();

const App = () => {
  const navigationRef = useRef();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    checkAuthStatus();
    
    const handleAppStateChange = (nextState) => {
      if (nextState === 'active') {
        checkAuthStatus();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (isLoggedIn && navigationRef.current) {
      navigationRef.current.navigate(getDashboardScreen());
    }
  }, [isLoggedIn, userRole]);

  const checkAuthStatus = async () => {
    try {
      const authenticated = await api.isAuthenticated();
      const userData = await api.getUserData();
      
      setIsLoggedIn(authenticated);
      if (userData) {
        setUserRole(userData.role);
      } else {
        setUserRole(null);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      setIsLoggedIn(false);
      setUserRole(null);
    }
  };

  const getDashboardScreen = () => {
    switch (userRole) {
      case 'admin':
        return 'AdminDashboard';
      case 'rider':
        return 'RiderDashboard';
      case 'customer':
        return 'CustomerDashboard';
      default:
        return 'HomeScreen';
    }
  };

  const getDashboardComponent = () => {
    const userRole = api.getUserData()?.role;
    switch (userRole) {
      case 'admin':
        return AdminDashboardSimple;
      case 'rider':
        return RiderDashboard;
      case 'customer':
        return CustomerDashboard;
      default:
        return HomeScreen;
    }
  };

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <StatusBar style="auto" />
        <Stack.Navigator initialRouteName="Login">
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Register" 
            component={RegisterScreen} 
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="CustomerDashboard" 
            component={CustomerDashboard} 
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="RiderDashboard" 
            component={RiderDashboard} 
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="AdminDashboard" 
            component={AdminDashboardSimple} 
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="VehicleForm" 
            component={VehicleForm} 
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="BookingsTable" 
            component={BookingsTable} 
            options={{ title: 'Bookings Table' }}
          />
          <Stack.Screen 
            name="Booking" 
            component={BookingScreen} 
            options={{ title: 'Book a Ride' }}
          />
          <Stack.Screen 
            name="CustomerLocation" 
            component={CustomerLocationScreen} 
            options={{ title: 'My Location' }}
          />
          <Stack.Screen 
            name="Home" 
            component={HomeScreen} 
            options={{ headerShown: false }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
};

export default App;
