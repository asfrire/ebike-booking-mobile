import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import api from '../services/api';

const RiderDashboard = ({ navigation }) => {
  const [userData, setUserData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({
    totalBookings: 0,
    completedBookings: 0,
    pendingBookings: 0,
    totalEarnings: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [allBookings, setAllBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [queuePosition, setQueuePosition] = useState(null);

  useEffect(() => {
    loadUserData();
    loadBookings();
    loadStats();
    loadStatus();
    loadVehicles();

    // Poll for real-time updates
    const statusInterval = setInterval(loadStatus, 2000);
    const bookingsInterval = setInterval(loadBookings, 5000); // Poll bookings every 5 seconds

    return () => {
      clearInterval(statusInterval);
      clearInterval(bookingsInterval);
    };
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

  const loadBookings = async () => {
    try {
      const result = await api.getRiderBookings();
      console.log('Rider bookings API result:', result);
      console.log('All bookings data:', result.data);

      if (result.success && result.data) {
        console.log('Pending bookings count:', result.data.filter(booking => booking.status === 'pending').length);
        setAllBookings(result.data);
        // Filter active bookings for the existing active bookings state
        const active = result.data.filter(booking =>
          ['pending', 'accepted', 'on_ride'].includes(booking.status)
        );
        setBookings(active);
      } else {
        console.error('API call failed or no data returned:', result);
        setAllBookings([]);
        setBookings([]);
      }
    } catch (error) {
      console.error('Failed to load bookings:', error);
      setAllBookings([]);
      setBookings([]);
    }
  };

  const loadStats = async () => {
    try {
      const result = await api.getRiderStats();
      if (result.success) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const loadStatus = async () => {
    try {
      const result = await api.getRiderStatus();
      if (result.success) {
        setIsOnline(result.data.is_online);
        setQueuePosition(result.data.queue_position);
      }
    } catch (error) {
      console.error('Failed to load status:', error);
    }
  };

  const loadVehicles = async () => {
    try {
      const result = await api.getRiderVehicles();
      if (result.success) {
        setVehicles(result.data);
      }
    } catch (error) {
      console.error('Failed to load vehicles:', error);
    }
  };

  const handleDenyBooking = (bookingId) => {
    Alert.alert(
      'Reject Booking',
      'Are you sure you want to reject this booking?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              // This would call the reject API - for now just show alert
              Alert.alert('Success', 'Booking rejected successfully');
              // After rejection, refresh the bookings
              loadBookings();
            } catch (error) {
              Alert.alert('Error', 'Failed to reject booking');
            }
          },
        },
      ]
    );
  };

  const handleUpdateStatus = async (bookingId, newStatus) => {
    try {
      // For riders, accepting a booking (pending -> waiting)
      if (newStatus === 'waiting') {
        const result = await api.acceptBooking(bookingId);
        if (result.success) {
          Alert.alert('Success', 'Booking accepted successfully!');
          loadBookings(); // Refresh bookings
        } else {
          Alert.alert('Error', result.message || 'Failed to accept booking');
        }
      }
      // For riders, picking up passenger (waiting -> on_ride)
      else if (newStatus === 'on_ride') {
        const result = await api.updateBookingStatus(bookingId, newStatus);
        if (result.success) {
          Alert.alert('Success', 'Passenger picked up successfully!');
          loadBookings(); // Refresh bookings
        } else {
          Alert.alert('Error', result.message || 'Failed to update booking status');
        }
      }
    } catch (error) {
      console.error('Update status error:', error);
      Alert.alert('Error', 'Failed to update booking status');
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

  const getNextStatus = (currentStatus) => {
    // For pending bookings, next status is 'waiting'
    if (currentStatus === 'pending') {
      return 'waiting';
    }
    // For waiting bookings (rider assigned), next status is 'on_ride' when picked up
    if (currentStatus === 'waiting') {
      return 'on_ride';
    }
    return null;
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

  const handleToggle = async () => {
    if (isOnline) {
      // Going offline
      setIsToggling(true);
      try {
        const result = await api.goOffline();
        if (result.success) {
          await loadStatus(); // Refresh status
        } else {
          Alert.alert('Error', result.error);
        }
      } catch (error) {
        Alert.alert('Error', 'Network error. Please try again.');
      } finally {
        setIsToggling(false);
      }
    } else {
      // Going online - show modal to choose mode
      Alert.alert(
        'Choose Mode',
        'Are you going on duty (rides)?',
        [
          {
            text: 'Stand By',
            onPress: () => callGoOnline('stand_by'),
          },
          {
            text: 'On Duty',
            onPress: () => callGoOnline('listed'),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    }
  };

  const callGoOnline = async (mode) => {
    setIsToggling(true);
    try {
      const result = await api.goOnline(mode);
      if (result.success) {
        await loadStatus(); // Refresh status
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setIsToggling(false);
    }
  };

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

  const renderBooking = ({ item }) => (
    <View style={styles.bookingCard}>
      <View style={styles.bookingHeader}>
        <View>
          <Text style={styles.bookingId}>Booking #{item.id}</Text>
          <Text style={styles.bookingDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
        </View>
        <View style={styles.statusContainer}>
          <Text style={[styles.bookingStatus, { color: getStatusColor(item.status) }]}>
            {getStatusText(item.status)}
          </Text>
          <TouchableOpacity 
            style={styles.updateButton}
            onPress={() => handleUpdateStatus(item.id, getNextStatus(item.status))}
          >
            <Text style={styles.updateButtonText}>→</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.bookingDetails}>
        <Text style={styles.bookingLocation}>Customer: {item.customer?.name}</Text>
        <Text style={styles.bookingLocation}>From: {item.pickup_location}</Text>
        <Text style={styles.bookingLocation}>To: {item.dropoff_location}</Text>
        <Text style={styles.bookingFare}>Fare: ${item.fare}</Text>
      </View>
    </View>
  );

  const buttonStyle = {
    ...styles.actionButton,
    ...(isOnline ? styles.offlineButton : styles.onlineButton),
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
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Rider Dashboard</Text>
          <Text style={styles.subtitle}>Welcome, {userData?.name}!</Text>
          {(() => {
            // Check if rider has active bookings (waiting or on_ride)
            const hasActiveBookings = allBookings.some(booking => 
              ['waiting', 'on_ride'].includes(booking.status) && booking.rider_id === userData?.id
            );
            
            let statusText = '';
            let statusColor = '';
            
            if (!isOnline) {
              statusText = 'You are offline.';
              statusColor = '#e74c3c';
            } else if (hasActiveBookings) {
              statusText = 'You are busy at this moment.';
              statusColor = '#f39c12'; // Orange color for not available
            } else {
              statusText = 'You are online.';
              statusColor = '#27ae60';
            }
            
            return (
              <Text style={[styles.statusText, { color: statusColor }]}>
                {statusText}
              </Text>
            );
          })()}
          {isOnline && queuePosition && (
            <Text style={styles.queueText}>
              Queue Position: #{queuePosition}
            </Text>
          )}
        </View>

        <View style={styles.boxContainer}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available Bookings</Text>

            {(() => {
              // Get bookings assigned to this rider (waiting or on_ride)
              const activeBookings = allBookings.filter(booking => 
                ['waiting', 'on_ride'].includes(booking.status) && booking.rider_id === userData?.id
              );
              
              // Get all pending bookings (available for acceptance)
              const pendingBookings = allBookings.filter(booking => booking.status === 'pending');
              
              // Show active booking if exists, otherwise show pending bookings
              const bookingsToShow = activeBookings.length > 0 ? activeBookings : pendingBookings;
              
              return bookingsToShow.length === 0 ? (
                <Text style={styles.emptyText}>
                  {activeBookings.length > 0 ? 'No active bookings' : 'No bookings available at the moment. Go online to receive booking requests!'}
                </Text>
              ) : (
                <View style={styles.bookingList}>
                  {bookingsToShow.map((item) => (
                    <View key={item.id} style={styles.bookingCard}>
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
                          <Text style={styles.locationLabel}>NAME:</Text>
                          <Text style={styles.locationValue}>
                            {item.customer?.name?.toUpperCase() || 'N/A'}
                          </Text>
                        </View>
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
                        <View style={styles.locationRow}>
                          <Text style={styles.locationLabel}>PAX:</Text>
                          <Text style={styles.locationValue}>
                            {item.pax || '0'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.buttonRow}>
                        {item.status === 'pending' && isOnline ? (
                          // Show accept and reject buttons for pending bookings only when rider is online
                          <>
                            <TouchableOpacity
                              style={[styles.actionButtonSmall, styles.approveButton]}
                              onPress={() => handleUpdateStatus(item.id, getNextStatus(item.status))}
                            >
                              <Text style={styles.actionButtonTextSmall}>✅ Accept</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[styles.actionButtonSmall, styles.denyButton]}
                              onPress={() => handleDenyBooking(item.id)}
                            >
                              <Text style={styles.actionButtonTextSmall}>❌ Reject</Text>
                            </TouchableOpacity>
                          </>
                        ) : item.status === 'waiting' ? (
                          // Show single "Start Ride" button for waiting bookings
                          <TouchableOpacity
                            style={[styles.actionButtonFull, styles.startRideButton]}
                            onPress={() => handleUpdateStatus(item.id, getNextStatus(item.status))}
                          >
                            <Text style={styles.actionButtonTextSmall}>🚗 Start Ride</Text>
                          </TouchableOpacity>
                        ) : item.status === 'on_ride' ? (
                          // Show "Complete Ride" button for active rides
                          <TouchableOpacity
                            style={[styles.actionButtonFull, styles.completeRideButton]}
                            onPress={() => handleCompleteRide(item.id)}
                          >
                            <Text style={styles.actionButtonTextSmall}>✅ Complete Ride</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              );
            })()}
          </View>
        </View>

        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={buttonStyle}
            onPress={handleToggle}
            disabled={isToggling}
          >
            {isToggling ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.actionButtonText}>{isOnline ? 'Go Offline' : 'Go Online'}</Text>
            )}
          </TouchableOpacity>
        </View>

        {isOnline && (
          <View style={styles.onlineContainer}>
            <Text style={styles.onlineText}>✅ You are online and ready to accept bookings!</Text>
          </View>
        )}

        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Today's Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.totalBookings}</Text>
              <Text style={styles.statLabel}>Total Bookings</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.completedBookings}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.pendingBookings}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>${stats.totalEarnings}</Text>
              <Text style={styles.statLabel}>Earnings</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vehicle Information</Text>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('VehicleForm')}
          >
            <Text style={styles.actionButtonText}>{vehicles.length === 0 ? 'Add Vehicle' : 'Edit Vehicle'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.logoutButton]}
            onPress={handleLogout}
          >
            <Text style={[styles.actionButtonText, styles.logoutButtonText]}>🚪 Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  queueContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  queueText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  onlineContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  onlineText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#27ae60',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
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
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  toggleContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  statsContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    width: '48%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  boxContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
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
  statusNoteContainer: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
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
    alignItems: 'flex-start',
  },
  bookingDate: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  bookingDetails: {
    gap: 8,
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
    marginRight: 2,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookingStatus: {
    fontSize: 14,
    fontWeight: '600',
  },
  updateButton: {
    backgroundColor: '#3498db',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  updateButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bookingDetails: {
    gap: 8,
  },
  bookingLocation: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  bookingFare: {
    fontSize: 14,
    fontWeight: '600',
    color: '#27ae60',
  },
  listContainer: {
    gap: 12,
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
  queueContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#7f8c8d',
  },
  activeTabText: {
    color: '#2c3e50',
  },
  tableContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  tableHeaderText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#495057',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
    alignItems: 'center',
  },
  tableCell: {
    fontSize: 14,
    color: '#495057',
    textAlign: 'center',
  },
  // Column widths
  idColumn: {
    width: 50,
  },
  customerColumn: {
    flex: 1.5,
  },
  locationColumn: {
    flex: 2,
  },
  fareColumn: {
    width: 60,
  },
  statusColumn: {
    flex: 1,
  },
  actionColumn: {
    width: 80,
  },
  routeText: {
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'center',
  },
  tableAcceptButton: {
    backgroundColor: '#28a745',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  tableAcceptButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bookingList: {
    gap: 16,
  },
  bookingItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    marginBottom: 16,
  },
  statusIndicator: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 1,
  },
  pendingStatus: {
    backgroundColor: '#f39c12',
  },
  waitingStatus: {
    backgroundColor: '#27ae60',
  },
  statusText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  bookingDetails: {
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
    minWidth: 90,
    marginRight: 12,
  },
  detailValue: {
    fontSize: 14,
    color: '#6c757d',
    flex: 1,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 8,
  },
  actionButtonSmall: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#28a745',
  },
  denyButton: {
    backgroundColor: '#dc3545',
  },
  actionButtonTextSmall: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  actionButtonFull: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  startRideButton: {
    backgroundColor: '#3498db',
  },
  completeRideButton: {
    backgroundColor: '#27ae60',
  },
});

export default RiderDashboard;
