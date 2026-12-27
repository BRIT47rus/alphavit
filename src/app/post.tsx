// The pet collection is web-only.
import { Redirect } from 'expo-router';
export default function PostFallback() {
  return <Redirect href="/" />;
}
