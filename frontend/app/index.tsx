import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet, Text, Image } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "../src/contexts/AuthContext";
import { colors } from "../src/theme/colors";

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.container} testID="splash-screen">
        <Image source={require("../assets/images/logo.png")} style={styles.logoImg} />
        <Text style={styles.tagline}>Annuaire & Marketplace d'Afrique de l'Ouest</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (!user) return <Redirect href="/(auth)/login" />;
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  logoImg: { width: 160, height: 160, resizeMode: "contain", borderRadius: 16 },
  tagline: {
    marginTop: 8,
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
  },
});
