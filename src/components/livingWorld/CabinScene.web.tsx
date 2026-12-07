import { View } from 'react-native';

// The phone cabin is drawn with a native 3D view. Browsers skip that view
// so the home screen can still open.
export function CabinScene() {
  return <View style={{ flex: 1 }} />;
}
