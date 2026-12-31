// Adds the iOS sign-in URL scheme once there's an iOS client ID in .env. Android needs nothing here.
module.exports = ({ config }) => {
  const id = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!id) return config;
  const iosUrlScheme = `com.googleusercontent.apps.${id.replace(".apps.googleusercontent.com", "")}`;
  return { ...config, plugins: [...config.plugins, ["@react-native-google-signin/google-signin", { iosUrlScheme }]] };
};
