import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';

const BookingsTable = () => {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBookings();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      const interval = setInterval(() => {
        loadBookings();
      }, 5000);

      return () => clearInterval(interval);
    }, [])
  );

  const loadBookings = async () => {
    try {
      const result = await api.getAllBookings();
      if (result.success) {
        setBookings(result.data);
      }
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const columnWidths = {
    id: 35,
    customer: 70,
    rider: 70,
    status: 60,
    fare: 50,
    date: 75,
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3498db" />
          <Text style={styles.loadingText}>Loading Bookings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>All Bookings</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, {width: columnWidths.id}]}>ID</Text>
              <Text style={[styles.tableHeaderText, {width: columnWidths.customer}]}>Customer</Text>
              <Text style={[styles.tableHeaderText, {width: columnWidths.rider}]}>Rider</Text>
              <Text style={[styles.tableHeaderText, {width: columnWidths.status}]}>Status</Text>
              <Text style={[styles.tableHeaderText, {width: columnWidths.fare}]}>Fare</Text>
              <Text style={[styles.tableHeaderText, {width: columnWidths.date}]}>Date</Text>
            </View>
            {bookings.map((item, index) => (
              <View key={item.id} style={[styles.tableRow, index % 2 === 0 ? styles.evenRow : styles.oddRow]}>
                <Text style={[styles.tableCell, {width: columnWidths.id}]}>{item.id}</Text>
                <Text style={[styles.tableCell, {width: columnWidths.customer}]}>{item.customer?.name || 'N/A'}</Text>
                <Text style={[styles.tableCell, {width: columnWidths.rider}]}>{item.bookingRiders?.[0]?.rider?.user?.name || 'N/A'}</Text>
                <Text style={[styles.tableCell, {width: columnWidths.status}]}>{item.status}</Text>
                <Text style={[styles.tableCell, {width: columnWidths.fare}]}>${item.total_fare}</Text>
                <Text style={[styles.tableCell, {width: columnWidths.date}]}>{new Date(item.created_at).toLocaleDateString()}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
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
    marginTop: 10,
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  table: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#3498db',
    paddingVertical: 8,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  tableHeaderText: {
    color: '#ffffff',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 12,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  evenRow: {
    backgroundColor: '#f8f9fa',
  },
  oddRow: {
    backgroundColor: '#ffffff',
  },
  tableCell: {
    paddingVertical: 8,
    textAlign: 'center',
    fontSize: 12,
    color: '#2c3e50',
    width: 120,
  },
  riderColumn: {
    width: 120,
  },
  statusColumn: {
    width: 100,
  },
  fareColumn: {
    width: 80,
  },
  dateColumn: {
    width: 120,
  },
});

export default BookingsTable;
