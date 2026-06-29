import { usePathname } from 'expo-router';
import { useStore } from '@/store';

export function useTabBarVisibility() {
  const isTourActuallyRendering = useStore((s) => s.isTourActuallyRendering);
  const pathname = usePathname();

  const isProfileEditRoute = pathname.includes('/profile-edit');

  const tabBarHidden =
    isTourActuallyRendering ||
    isProfileEditRoute;

  return !tabBarHidden; // returns true when tab bar should be VISIBLE
}
