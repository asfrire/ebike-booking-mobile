import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
} from 'react-native';
import api from '../services/api';

const HomeScreen = ({ navigation, route }) => {
  const [userData, setUserData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const user = await api.getUserData();
      if (user) {
        setUserData(user);
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              await api.logout();
              navigation.replace('Login');
            } catch (error) {
              console.error('Logout error:', error);
              // Even if logout request fails, navigate to login
              navigation.replace('Login');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const handleBookBike = () => {
    Alert.alert('Book Bike', 'Bike booking feature coming soon!');
  };

  const handleViewBookings = () => {
    Alert.alert('My Bookings', 'Your bookings will appear here!');
  };

  const handleProfile = () => {
    Alert.alert('Profile', 'Profile feature coming soon!');
  };

  const handleSettings = () => {
    Alert.alert('Settings', 'Settings feature coming soon!');
  };

  // Get user role to show appropriate dashboard info
  const getUserRole = () => {
    if (userData) {
      return userData.role;
    }
    return 'customer'; // fallback
  };

  const getDashboardInfo = () => {
    const role = getUserRole();
    switch (role) {
      case 'admin':
        return {
          title: 'Admin Dashboard',
          subtitle: 'Manage the entire e-bike system',
          features: ['User Management', 'Booking Management', 'System Analytics', 'Revenue Tracking']
        };
      case 'rider':
        return {
          title: 'Rider Dashboard',
          subtitle: 'Manage your rides and earnings',
          features: ['Active Bookings', 'Route Management', 'Earnings Overview', 'Performance Stats']
        };
      case 'customer':
        return {
          title: 'Customer Dashboard',
          subtitle: 'Book and manage your rides',
          features: ['Book New Ride', 'My Bookings', 'Payment History', 'Profile Settings']
        };
      default:
        return {
          title: 'Welcome',
          subtitle: 'E-Bike Booking System',
          features: ['Book New Ride', 'My Bookings', 'Support', 'Settings']
        };
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const dashboardInfo = getDashboardInfo();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>{dashboardInfo.title}</Text>
          <Text style={styles.subtitle}>{dashboardInfo.subtitle}</Text>
          {userData && (
            <Text style={styles.welcomeText}>Welcome, {userData.name}!</Text>
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Quick Actions</Text>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleBookBike}
            >
              <Text style={styles.actionButtonText}>🚲 Book a Bike</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleViewBookings}
            >
              <Text style={styles.actionButtonText}>📋 My Bookings</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Role</Text>
            <View style={styles.roleContainer}>
              <Text style={styles.roleText}>{getUserRole()?.toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Available Features</Text>
            <View style={styles.featuresContainer}>
              {dashboardInfo.features.map((feature, index) => (
                <View key={index} style={styles.featureItem}>
                  <Text style={styles.featureText}>• {feature}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Account</Text>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleProfile}
            >
              <Text style={styles.actionButtonText}>👤 Profile</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleSettings}
            >
              <Text style={styles.actionButtonText}>⚙️ Settings</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.actionButton, styles.logoutButton]}
              onPress={handleLogout}
            >
              <Text style={[styles.actionButtonText, styles.logoutButtonText]}>🚪 Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  content: {
    gap: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  actionButton: {
    backgroundColor: '#3498db',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: '#e74c3c',
  },
  logoutButtonText: {
    color: '#ffffff',
  },
welcomeText: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  roleContainer: {
    backgroundColor: '#3498db',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  featuresContainer: {
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  featureText: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 8,
  },
});

export default HomeScreen;
