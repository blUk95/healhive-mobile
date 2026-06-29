import { SafeAreaProvider } from 'react-native-safe-area-context';

export const parameters = {
  viewport: {
    viewports: {
      iPhoneSE: {
        name: 'iPhone SE',
        styles: {
          width: '375px',
          height: '667px',
        },
      },
      iPhone13Mini: {
        name: 'iPhone 13 mini',
        styles: {
          width: '375px',
          height: '812px',
        },
      },
      iPhone15: {
        name: 'iPhone 15',
        styles: {
          width: '393px',
          height: '852px',
        },
      },
      iPhone15ProMax: {
        name: 'iPhone 15 Pro Max',
        styles: {
          width: '430px',
          height: '932px',
        },
      },
    },
  },
};

export const decorators = [
  (Story) => (
    <SafeAreaProvider>
      <Story />
    </SafeAreaProvider>
  ),
];

