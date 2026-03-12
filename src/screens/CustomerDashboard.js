import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  SectionList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import io from 'socket.io-client';
import api from '../services/api';

const CustomerDashboard = ({ navigation }) => {
  const [userData, setUserData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [cancellingBookingId, setCancellingBookingId] = useState(null);
  const [onlineRiders, setOnlineRiders] = useState(0);
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    loadUserData();
    loadBookings();
    loadOnlineRiders();
    loadAddresses();

    // Poll for online riders count every 2 seconds
    const onlineInterval = setInterval(loadOnlineRiders, 2000);

    // Poll for bookings every 5 seconds for real-time updates
    const bookingsInterval = setInterval(loadBookings, 5000);

    return () => {
      clearInterval(onlineInterval);
      clearInterval(bookingsInterval);
    };
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadAddresses();
    }, [])
  );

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

  const loadBookings = async () => {
    try {
      const result = await api.getBookings();
      if (result.success) {
        setBookings(result.data);
      }
    } catch (error) {
      console.error('Failed to load bookings:', error);
    }
  };

  const loadOnlineRiders = async () => {
    const result = await api.getOnlineRidersCount();
    if (result.success) {
      setOnlineRiders(result.data.online_riders);
    }
  };

  const loadAddresses = async () => {
    try {
      const result = await api.getCustomerAddresses();
      if (result.success) {
        setAddresses(result.data);
      }
    } catch (error) {
      console.error('Failed to load addresses:', error);
    }
  };

  const handleBookBike = () => {
    // Check if no riders are online before allowing booking
    if (onlineRiders === 0) {
      Alert.alert(
        'No Riders Available',
        'There are currently no riders online at this moment. Please try again later.',
        [
          {
            text: 'OK',
            style: 'default',
          },
        ]
      );
      return;
    }
    
    navigation.navigate('Booking');
  };

  const handleCancelBooking = async (bookingId) => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking?',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            setCancellingBookingId(bookingId);
            try {
              const result = await api.cancelBooking(bookingId);
              if (result.success) {
                // Update the booking status locally
                setBookings(prevBookings =>
                  prevBookings.map(booking =>
                    booking.id === bookingId
                      ? { ...booking, status: 'cancelled' }
                      : booking
                  )
                );
                Alert.alert('Success', 'Booking cancelled successfully');
              } else {
                Alert.alert('Error', result.error || 'Failed to cancel booking');
              }
            } catch (error) {
              console.error('Cancel booking error:', error);
              Alert.alert('Error', 'Failed to cancel booking. Please try again.');
            } finally {
              setCancellingBookingId(null);
            }
          },
        },
      ]
    );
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
            setIsLoggingOut(true);
            try {
              await api.logout();
              navigation.replace('Login');
            } catch (error) {
              console.error('Logout error:', error);
              navigation.replace('Login');
            } finally {
              setIsLoggingOut(false);
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const renderSectionHeader = ({ section }) => {
    if (section.key === 'header') {
      return (
        <View style={styles.header}>
          <Text style={styles.title}>Customer Dashboard</Text>
          <Text style={styles.subtitle}>Welcome, {userData?.name}!</Text>
          <Text style={styles.onlineRidersText}>Riders Online: {onlineRiders}</Text>
        </View>
      );
    }
    if (section.key === 'actions') {
      // Check for active bookings
      const activeBookings = bookings.filter(booking =>
        ['pending', 'waiting', 'on_ride'].includes(booking.status)
      );
      const hasActiveBooking = activeBookings.length > 0;
      const isDisabled = addresses.length === 0 || hasActiveBooking;

      return (
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, isDisabled && styles.disabledButton]}
            onPress={handleBookBike}
            disabled={isDisabled}
          >
            <Text style={styles.actionButtonText}>🚲 Book a Ride</Text>
          </TouchableOpacity>
          {addresses.length === 0 && (
            <Text style={styles.disabledText}>Please set your address first to book a ride.</Text>
          )}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('CustomerLocation')}
          >
            <Text style={styles.actionButtonText}>🏠 My Location</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (section.key === 'bookings') {
      return <Text style={styles.sectionTitle}>Current Booking</Text>;
    }
    if (section.key === 'account') {
      return <Text style={styles.sectionTitle}>Account</Text>;
    }
    return null;
  };

  const renderSectionFooter = ({ section }) => {
    if (section.key === 'account') {
      return (
        <TouchableOpacity 
          style={[styles.actionButton, styles.logoutButton]}
          onPress={handleLogout}
        >
          <Text style={[styles.actionButtonText, styles.logoutButtonText]}>🚪 Logout</Text>
        </TouchableOpacity>
      );
    }
    return null;
  };

  const getSections = () => {
    // Filter to only active bookings (pending, waiting, on_ride)
    const activeBookings = bookings.filter(booking => 
      ['pending', 'waiting', 'on_ride'].includes(booking.status)
    );
    
    // Show only the most recent active booking, or an empty placeholder
    const currentBooking = activeBookings.length > 0 ? [activeBookings[0]] : [{id: 'no-bookings'}];
    
    const sections = [
      { key: 'header', data: [{}] },
      { key: 'actions', data: [{}] },
      { key: 'bookings', data: currentBooking },
      { key: 'account', data: [{}] },
    ];
    return sections;
  };

  const renderItem = ({ item, section }) => {
    if (section.key === 'header' || section.key === 'actions' || section.key === 'account') {
      return null; // Handled by header/footer
    }
    if (section.key === 'bookings') {
      if (bookings.filter(booking => ['pending', 'waiting', 'on_ride'].includes(booking.status)).length === 0) {
        return (
          <View style={styles.emptyBookingContainer}>
            <Text style={styles.emptyBookingTitle}>No Active Bookings</Text>
            <Text style={styles.emptyBookingText}>
              You don't have any current bookings. Tap "Book a Ride" above to schedule your next trip!
            </Text>
          </View>
        );
      }
      return renderBooking({ item });
    }
    return null;
  };

  const renderBooking = ({ item }) => {
    const canCancel = item.status !== 'waiting' && item.status !== 'on_ride' && item.status !== 'cancelled';
    const canStartRide = item.status === 'waiting';
    const canCompleteRide = item.status === 'on_ride';
    const isCancelling = cancellingBookingId === item.id;

    // Status color mapping
    const getStatusColor = (status) => {
      switch (status) {
        case 'pending': return '#f39c12'; // Orange
        case 'waiting': return '#3498db'; // Blue
        case 'on_ride': return '#27ae60'; // Green
        case 'done': return '#2ecc71'; // Dark green
        case 'cancelled': return '#e74c3c'; // Red
        default: return '#7f8c8d'; // Gray
      }
    };

    const getStatusText = (status) => {
      switch (status) {
        case 'pending': return 'Finding Rider';
        case 'waiting': return 'For pickup';
        case 'on_ride': return 'On The Way';
        case 'done': return 'Completed';
        case 'cancelled': return 'Cancelled';
        default: return status;
      }
    };

    const handleCompleteRide = async (bookingId) => {
      try {
        const result = await api.updateBookingStatus(bookingId, 'completed');
        if (result.success) {
          Alert.alert('Success', 'Ride completed successfully!');
          loadBookings();
        } else {
          Alert.alert('Error', result.error || 'Failed to complete ride');
        }
      } catch (error) {
        console.error('Complete ride error:', error);
        Alert.alert('Error', 'Failed to complete ride. Please try again.');
      }
    };

    const handleStartRide = async (bookingId) => {
      try {
        const result = await api.updateBookingStatus(bookingId, 'on_ride');
        if (result.success) {
          Alert.alert('Success', 'Ride started successfully!');
          loadBookings();
        } else {
          Alert.alert('Error', result.error || 'Failed to start ride');
        }
      } catch (error) {
        console.error('Start ride error:', error);
        Alert.alert('Error', 'Failed to start ride. Please try again.');
      }
    };

    return (
      <View style={styles.bookingCard}>
        <View style={styles.bookingHeader}>
          <View style={styles.statusContainer}>
            <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              {getStatusText(item.status)}
            </Text>
          </View>
          <View style={styles.dateContainer}>
            <Text style={styles.bookingDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
          </View>
        </View>
        {item.status === 'waiting' && (
          <View style={styles.statusNoteContainer}>
            <Text style={styles.statusNote}>
              Please wait for your rider to arrive.
            </Text>
          </View>
        )}
        <View style={styles.bookingDetails}>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>FROM:</Text>
            <Text style={[styles.locationValue, styles.fromLocation]}>
              {item.pickup_location?.toUpperCase()}
            </Text>
          </View>
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>TO:</Text>
            <Text style={[styles.locationValue, styles.toLocation]}>
              {item.dropoff_location?.toUpperCase()}
            </Text>
          </View>
        </View>
        {canCompleteRide && (
          <TouchableOpacity
            style={[styles.completeRideButton]}
            onPress={() => handleCompleteRide(item.id)}
          >
            <Text style={styles.completeRideButtonText}>✅ Complete Ride</Text>
          </TouchableOpacity>
        )}
        {canStartRide && (
          <TouchableOpacity
            style={[styles.startRideButton]}
            onPress={() => handleStartRide(item.id)}
          >
            <Text style={styles.startRideButtonText}>🚗 Start Ride</Text>
          </TouchableOpacity>
        )}
        {canCancel && (
          <TouchableOpacity
            style={[styles.cancelButton, isCancelling && styles.cancelButtonDisabled]}
            onPress={() => handleCancelBooking(item.id)}
            disabled={isCancelling}
          >
            <Text style={[styles.cancelButtonText, isCancelling && styles.cancelButtonTextDisabled]}>
              {isCancelling ? 'Cancelling...' : '❌ Cancel Booking'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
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

  return (
    <SafeAreaView style={styles.container}>
      <SectionList
        sections={getSections()}
        renderSectionHeader={renderSectionHeader}
        renderSectionFooter={renderSectionFooter}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.id || index}`}
        contentContainerStyle={styles.scrollContainer}
        stickySectionHeadersEnabled={false}
      />
      {isLoggingOut && (
        <View style={styles.logoutOverlay}>
          <ActivityIndicator size="large" color="#e74c3c" />
          <Text style={styles.logoutText}>Logging out...</Text>
        </View>
      )}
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
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  onlineRidersText: {
    fontSize: 14,
    color: '#27ae60',
    fontWeight: '600',
    marginTop: 4,
  },
  actionsContainer: {
    marginBottom: 24,
  },
  actionButton: {
    backgroundColor: '#3498db',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  disabledButton: {
    backgroundColor: '#bdc3c7',
    opacity: 0.6,
  },
  disabledText: {
    fontSize: 14,
    color: '#e74c3c',
    textAlign: 'center',
    marginBottom: 12,
    fontStyle: 'italic',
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
  logoutOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutText: {
    color: '#ffffff',
    fontSize: 16,
    marginTop: 10,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
    paddingHorizontal: 24,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
    minWidth: 100,
    marginRight: 12,
    textAlign: 'left',
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  bookingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusContainer: {
    flex: 1,
  },
  statusBadge: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    textAlign: 'center',
    alignSelf: 'flex-start',
  },
  statusNote: {
    fontSize: 16,
    color: '#5a6c7d',
    marginTop: 8,
    fontWeight: 'bold',
    textAlign: 'center',
    opacity: 0.9,
  },
  dateContainer: {
    justifyContent: 'flex-start',
  },
  statusNoteContainer: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  bookingId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  bookingDate: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  bookingDetails: {
    gap: 8,
  },
  bookingStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#27ae60',
  },
  bookingLocation: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7f8c8d',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  locationLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7f8c8d',
    minWidth: 60,
    marginRight: 8,
  },
  locationValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7f8c8d',
    flex: 1,
  },
  fromLocation: {
    color: '#27ae60',
  },
  toLocation: {
    color: '#e74c3c',
  },
  cancelButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelButtonDisabled: {
    backgroundColor: '#bdc3c7',
    opacity: 0.6,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButtonTextDisabled: {
    color: '#7f8c8d',
  },
  startRideButton: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  startRideButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  completeRideButton: {
    backgroundColor: '#27ae60',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  completeRideButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  listContainer: {
    gap: 12,
  },
  emptyBookingContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  emptyBookingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyBookingText: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default CustomerDashboard;
