// ============================================================================
// ADMIN UTILITIES - Local-First Articles System
// ============================================================================
//
// This file provides utilities for managing admin access and functionality.
//
// ============================================================================

import { StorageService } from './storage';

export const AdminUtils = {
  // Set up admin access (run this once)
  setupAdmin: async () => {
    try {
      await StorageService.setAdminStatus(true);
      console.log('✅ Admin access granted successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to set admin status:', error);
      return false;
    }
  },

  // Check if admin is set up
  checkAdminSetup: async () => {
    const isAdmin = await StorageService.getAdminStatus();
    
    if (!isAdmin) {
      console.log('⚠️ Admin access not set up');
      console.log('Run AdminUtils.setupAdmin() to grant yourself access');
      return false;
    }
    
    console.log('✅ Admin access is configured');
    return true;
  },

  // Remove admin access
  removeAdmin: async () => {
    try {
      await StorageService.setAdminStatus(false);
      console.log('✅ Admin access removed');
      return true;
    } catch (error) {
      console.error('❌ Failed to remove admin status:', error);
      return false;
    }
  },

  // Toggle admin access
  toggleAdmin: async () => {
    try {
      const currentStatus = await StorageService.getAdminStatus();
      const newStatus = !currentStatus;
      await StorageService.setAdminStatus(newStatus);
      console.log(`✅ Admin access ${newStatus ? 'granted' : 'removed'}`);
      return newStatus;
    } catch (error) {
      console.error('❌ Failed to toggle admin status:', error);
      return false;
    }
  },

  // Get current admin status
  getAdminStatus: async () => {
    return await StorageService.getAdminStatus();
  },
};
