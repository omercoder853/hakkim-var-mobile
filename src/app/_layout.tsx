import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';

import { ChatContextProvider } from '@/contextapis/ChatContext';
import { FeedbackProvider } from '@/contextapis/FeedbackContext';
import CustomAlert from '@/shared/components/CustomAlert';
import CustomToast from '@/shared/components/CustomToast';

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <FeedbackProvider>
        <ChatContextProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="chat" />
          </Stack>
          <CustomAlert />
          <CustomToast />
        </ChatContextProvider>
      </FeedbackProvider>
    </ThemeProvider>
  );
}
