import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';

const CustomerLocationScreen = ({ navigation }) => {
  const [addresses, setAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subdivision: '',
    street: '',
    block: '',
    lot: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAddresses = async () => {
    try {
      const result = await api.getCustomerAddresses();
      if (result.success) {
        setAddresses(result.data);
      }
    } catch (error) {
      console.error('Error loading addresses:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubdivisionSelect = (subdivision) => {
    setFormData(prev => ({
      ...prev,
      subdivision,
    }));
  };

  const handleEdit = () => {
    setFormData({
      subdivision: addresses[0].subdivision,
      street: addresses[0].street,
      block: addresses[0].block,
      lot: addresses[0].lot,
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    // Validate
    const requiredFields = ['subdivision', 'street', 'block', 'lot'];
    const missingFields = requiredFields.filter(field => !formData[field].trim());

    if (missingFields.length > 0) {
      Alert.alert('Error', `Please fill in all fields: ${missingFields.join(', ')}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.createCustomerAddress(formData);
      if (result.success) {
        Alert.alert('Success', 'Address saved successfully!');
        setFormData({
          subdivision: '',
          street: '',
          block: '',
          lot: '',
        });
        setShowForm(false);
        loadAddresses(); // Reload addresses
      } else {
        Alert.alert('Error', result.error || 'Failed to save address');
      }
    } catch (error) {
      console.error('Submit error:', error);
      Alert.alert('Error', 'Failed to save address. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3498db" />
            <Text style={styles.loadingText}>Loading Locations...</Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>My Locations</Text>
          <Text style={styles.subtitle}>Manage my address information</Text>
        </View>

        <View style={styles.content}>
          {addresses.length === 0 || showForm ? (
            <View style={styles.form}>
              <Text style={styles.formTitle}>🏠 {addresses.length === 0 ? 'Set My Location' : 'Edit My Location'}</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>🏠 Subdivision *</Text>
                <View style={styles.subdivisionContainer}>
                  <TouchableOpacity
                    style={[
                      styles.subdivisionButton,
                      formData.subdivision === 'primera' && styles.subdivisionButtonSelected,
                    ]}
                    onPress={() => handleSubdivisionSelect('primera')}
                  >
                    <Text style={[
                      styles.subdivisionButtonText,
                      formData.subdivision === 'primera' && styles.subdivisionButtonTextSelected,
                    ]}>Primera</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.subdivisionButton,
                      formData.subdivision === 'sonera' && styles.subdivisionButtonSelected,
                    ]}
                    onPress={() => handleSubdivisionSelect('sonera')}
                  >
                    <Text style={[
                      styles.subdivisionButtonText,
                      formData.subdivision === 'sonera' && styles.subdivisionButtonTextSelected,
                    ]}>Sonera</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>🛣️ Street *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter street"
                  value={formData.street}
                  onChangeText={(value) => handleInputChange('street', value)}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>🏢 Block *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter block"
                  value={formData.block}
                  onChangeText={(value) => handleInputChange('block', value)}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>🏡 Lot *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter lot"
                  value={formData.lot}
                  onChangeText={(value) => handleInputChange('lot', value)}
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, isSubmitting && styles.disabledButton]}
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.submitButtonText}>Save Location</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.addressCard}>
              <View style={styles.addressHeader}>
                <Text style={styles.addressTitle}>🏠 My Location</Text>
                <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
                  <Text style={styles.editButtonText}>Edit</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.addressDetails}>
                <Text style={styles.detailLabel}>🏠 Subdivision:</Text>
                <Text style={styles.detailValue}>{addresses[0].subdivision}</Text>
              </View>
              <View style={styles.addressDetails}>
                <Text style={styles.detailLabel}>🛣️ Street:</Text>
                <Text style={styles.detailValue}>{addresses[0].street}</Text>
              </View>
              <View style={styles.addressDetails}>
                <Text style={styles.detailLabel}>🏢 Block:</Text>
                <Text style={styles.detailValue}>{addresses[0].block}</Text>
              </View>
              <View style={styles.addressDetails}>
                <Text style={styles.detailLabel}>🏡 Lot:</Text>
                <Text style={styles.detailValue}>{addresses[0].lot}</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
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
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  actionsContainer: {
    marginBottom: 24,
  },
  addButton: {
    backgroundColor: '#27ae60',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  form: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 20,
    textAlign: 'center',
  },
  subdivisionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  subdivisionButton: {
    flex: 1,
    backgroundColor: '#ecf0f1',
    borderWidth: 1,
    borderColor: '#bdc3c7',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  subdivisionButtonSelected: {
    backgroundColor: '#27ae60',
  },
  subdivisionButtonText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  subdivisionButtonTextSelected: {
    color: '#ffffff',
  },
  inputGroup: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 16,
    fontSize: 16,
    color: '#2c3e50',
  },
  submitButton: {
    backgroundColor: '#27ae60',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  addressCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  addressTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  editButton: {
    backgroundColor: '#3498db',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  addressDetails: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#34495e',
    width: 120,
  },
  detailValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7f8c8d',
    flex: 1,
    textTransform: 'capitalize',
  },
});

export default CustomerLocationScreen;
