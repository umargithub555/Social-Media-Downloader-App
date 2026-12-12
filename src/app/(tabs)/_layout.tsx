import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '@/constants/theme';
import { useDownloader } from '@/context/DownloaderContext';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { history, activeJobs } = useDownloader();

  const activeCount = activeJobs.filter(
    (j) =>
      j.status === 'resolving' ||
      j.status === 'downloading' ||
      j.status === 'saving'
  ).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.bgElevated,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 62 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11.5,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Download',
          tabBarBadge: activeCount > 0 ? activeCount : undefined,
          tabBarBadgeStyle: styles.badge,
          tabBarIcon: ({ focused }) => (
            <View style={focused ? styles.activeIconBg : undefined}>
              <Ionicons
                name={focused ? 'flash' : 'flash-outline'}
                size={22}
                color={focused ? COLORS.accent : COLORS.textMuted}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: 'Library',
          tabBarBadge: history.length > 0 ? history.length : undefined,
          tabBarBadgeStyle: styles.badgeSubtle,
          tabBarIcon: ({ focused }) => (
            <View style={focused ? styles.activeIconBg : undefined}>
              <Ionicons
                name={focused ? 'play-circle' : 'play-circle-outline'}
                size={23}
                color={focused ? COLORS.accent : COLORS.textMuted}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ focused }) => (
            <View style={focused ? styles.activeIconBg : undefined}>
              <Ionicons
                name={focused ? 'options' : 'options-outline'}
                size={22}
                color={focused ? COLORS.accent : COLORS.textMuted}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  activeIconBg: {
    backgroundColor: 'rgba(6, 182, 212, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badge: {
    backgroundColor: COLORS.primary,
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  badgeSubtle: {
    backgroundColor: COLORS.surfaceHighlight,
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '700',
  },
});
