import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link, router, Stack } from 'expo-router';

export default function NotFoundScreen() {
  useEffect(() => {
    // Automatically redirect back to home if an unmatched route occurs
    const timer = setTimeout(() => {
      router.replace('/');
    }, 200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Stack.Screen options={{ title: 'Page Not Found', headerShown: false }} />
      <View style={styles.container}>
        <Text style={styles.title}>Redirecting to Dashboard...</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Go to Home</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#0D0C12',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F2F3F5',
    marginBottom: 16,
  },
  link: {
    marginTop: 15,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#1E2026',
    borderRadius: 12,
  },
  linkText: {
    fontSize: 15,
    color: '#4CAF50',
    fontWeight: '600',
  },
});
