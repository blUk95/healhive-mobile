import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/src/ui/theme';
import { Home, Heart, Lightbulb, User, Waves } from 'lucide-react-native';

/**
 * Tab Bar Component demonstrating safe area handling
 */
const TabBar: React.FC<{
  activeTab: string;
  onTabPress: (tab: string) => void;
}> = ({ activeTab, onTabPress }) => {
  const { colors, spacing } = useTheme();
  
  const tabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'mood', label: 'Mood', icon: Heart },
    { id: 'calm', label: 'Calm Kit', icon: Waves },
    { id: 'insights', label: 'Insights', icon: Lightbulb },
    { id: 'profile', label: 'Profile', icon: User },
  ];
  
  return (
    <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.background }}>
      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: colors.background,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingTop: spacing.MD,
            paddingBottom: spacing.MD,
          },
        ]}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.tab}
              onPress={() => onTabPress(tab.id)}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
            >
              <Icon
                size={24}
                color={isActive ? colors.primary : colors.textSecondary}
                fill={isActive ? colors.primary : 'none'}
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? colors.primary : colors.textSecondary,
                    fontSize: 12,
                  },
                ]}
                allowFontScaling={true}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    minHeight: 44,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  tabLabel: {
    marginTop: 4,
    fontWeight: '500',
  },
});

export default {
  title: 'UI/TabBar',
  component: TabBar,
};

export const Default = () => {
  const [activeTab, setActiveTab] = React.useState('home');
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <TabBar activeTab={activeTab} onTabPress={setActiveTab} />
    </View>
  );
};

export const ActiveMood = () => {
  const [activeTab, setActiveTab] = React.useState('mood');
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <TabBar activeTab={activeTab} onTabPress={setActiveTab} />
    </View>
  );
};

