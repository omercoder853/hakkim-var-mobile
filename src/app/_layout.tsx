import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthContextProvider, useAuth } from '@/contextapis/AuthContext';
import { ChatContextProvider } from '@/contextapis/ChatContext';
import { FeedbackProvider } from '@/contextapis/FeedbackContext';
import { Colors } from '@/constants/colors';
import CustomAlert from '@/shared/components/CustomAlert';
import CustomToast from '@/shared/components/CustomToast';

function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.active} />
      </View>
    );
  }

  const navigator = (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="saved-legal-tips" />
        <Stack.Screen name="chat" />
        <Stack.Screen name="case/[chatId]" />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );

  return (
    <>
      {isAuthenticated ? <ChatContextProvider>{navigator}</ChatContextProvider> : navigator}
      <CustomAlert />
      <CustomToast />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.gestureHandlerRoot}>
      <ThemeProvider value={DefaultTheme}>
        <FeedbackProvider>
          <AuthContextProvider>
            <RootNavigator />
          </AuthContextProvider>
        </FeedbackProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  gestureHandlerRoot: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
