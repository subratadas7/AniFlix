import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { GlassTabBar, GlassTabButton } from '@/components/GlassTabBar';
import { AniFlixColors } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <View style={styles.root}>
      <Tabs>
        <TabSlot style={styles.slot} />
        <TabList asChild>
          <GlassTabBar>
            <TabTrigger name="home" href="/" asChild>
              <GlassTabButton
                label="Home"
                icon={{ ios: 'house.fill', android: 'home', web: 'home' }}
              />
            </TabTrigger>
            <TabTrigger name="discover" href="/discover" asChild>
              <GlassTabButton
                label="Discover"
                icon={{ ios: 'safari.fill', android: 'explore', web: 'explore' }}
              />
            </TabTrigger>
            <TabTrigger name="search" href="/search" asChild>
              <GlassTabButton
                label="Search"
                icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              />
            </TabTrigger>
            <TabTrigger name="my-list" href="/my-list" asChild>
              <GlassTabButton
                label="My List"
                icon={{ ios: 'bookmark.fill', android: 'bookmark', web: 'bookmark' }}
              />
            </TabTrigger>
            <TabTrigger name="profile" href="/profile" asChild>
              <GlassTabButton
                label="Profile"
                icon={{ ios: 'person.crop.circle.fill', android: 'person', web: 'person' }}
              />
            </TabTrigger>
          </GlassTabBar>
        </TabList>
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AniFlixColors.bg,
  },
  slot: {
    flex: 1,
  },
});
