module.exports = {
  testRunner: {
    args: {
      '$0': 'jest',
      config: 'e2e/jest.config.js'
    },
    jest: {
      setupTimeout: 120000
    }
  },
  apps: {
    'ios.debug': {
      type: 'ios.app',
      binaryPath: 'ios/build/Build/Products/Debug-iphonesimulator/healhive.app',
      build: 'xcodebuild -workspace ios/healhive.xcworkspace -scheme healhive -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build'
    }
  },
  devices: {
    simulator: {
      type: 'ios.simulator',
      device: {
        type: 'iPhone SE (2nd generation)'
      }
    },
    'simulator.13mini': {
      type: 'ios.simulator',
      device: { type: 'iPhone 13 mini' }
    },
    'simulator.15': {
      type: 'ios.simulator',
      device: { type: 'iPhone 15' }
    },
    'simulator.15ProMax': {
      type: 'ios.simulator',
      device: { type: 'iPhone 15 Pro Max' }
    }
  },
  configurations: {
    'ios.se': {
      device: 'simulator',
      app: 'ios.debug'
    },
    'ios.13mini': {
      device: 'simulator.13mini',
      app: 'ios.debug'
    },
    'ios.15': {
      device: 'simulator.15',
      app: 'ios.debug'
    },
    'ios.15ProMax': {
      device: 'simulator.15ProMax',
      app: 'ios.debug'
    }
  }
};

