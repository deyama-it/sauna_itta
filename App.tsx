import { RewardDialog } from './src/components/RewardDialog';
import { SettingsProvider, useSettings } from './src/components/SettingsProvider';
import { WardrobeScreen } from './src/screens/WardrobeScreen';
import { SettingsScreen, DisplayModeScreen, AboutScreen } from './src/screens/SettingsScreen';
import { NavigationContainer } from '@react-navigation/native';
import type { LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Platform, StyleSheet, View } from 'react-native';

import type { RootStackParamList } from './src/navigation/types';
import { CreateLogScreen } from './src/screens/CreateLogScreen';
import { EditLogScreen } from './src/screens/EditLogScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LogDetailScreen } from './src/screens/LogDetailScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const webLinking: LinkingOptions<RootStackParamList> = {
  prefixes: [],
  config: {
    initialRouteName: 'Home',
    screens: {
      Home: '',
      Settings: 'settings',
      DisplayMode: 'settings/display',
      Wardrobe: 'settings/wardrobe',
      About: 'settings/about',
      CreateLog: 'records/new',
      LogDetail: 'records/:logId',
      EditLog: 'records/:logId/edit',
    },
  },
};

function AppNavigation() {
  const { colors, dark } = useSettings();
  return (
    <NavigationContainer
      linking={Platform.OS === 'web' ? webLinking : undefined}
      documentTitle={{
        formatter: (options) =>
          options?.title ? `${options.title} | サウナ行った` : 'サウナ行った',
      }}
    >
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack.Navigator
        screenOptions={{
          contentStyle: { backgroundColor: colors.paper },
          headerShadowVisible: false,
          headerTitleAlign: 'center',
          headerBackButtonDisplayMode: 'minimal',
          headerTitleStyle: { fontSize: 21, fontWeight: '800' },
          headerStyle: { backgroundColor: colors.paper },
          headerTintColor: colors.ink,
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{
          title: '設定', headerShown: false, presentation: 'transparentModal',
          contentStyle: { backgroundColor: 'transparent' },
        }} />
        <Stack.Screen name="DisplayMode" component={DisplayModeScreen} options={{ title: '表示モード' }} />
        <Stack.Screen name="Wardrobe" component={WardrobeScreen} options={{ title: '着せ替え' }} />
        <Stack.Screen name="About" component={AboutScreen} options={{ title: 'このアプリについて' }} />
        <Stack.Screen
          name="CreateLog"
          component={CreateLogScreen}
          options={{ title: '今日のサウナ' }}
        />
        <Stack.Screen
          name="LogDetail"
          component={LogDetailScreen}
          options={{ title: 'サウナ記録' }}
        />
        <Stack.Screen
          name="EditLog"
          component={EditLogScreen}
          options={{ title: '記録を編集' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return <SettingsProvider><AppLayout /></SettingsProvider>;
}

function AppLayout() {
  const { colors } = useSettings();
  if (Platform.OS !== 'web') {
    return <AppNavigation />;
  }

  return (
    <View style={[styles.webBackground, { backgroundColor: colors.outside }]}>
      <View style={styles.webPage}>
        <AppNavigation />
        <RewardDialog />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webBackground: {
    alignItems: 'center',
    flex: 1,
  },
  webPage: {
    flex: 1,
    maxWidth: 640,
    width: '100%',
  },
});
