import { WebView as NativeWebView } from 'react-native-webview';
import { withAppTheme } from './native';
export const WebView = withAppTheme(NativeWebView);
