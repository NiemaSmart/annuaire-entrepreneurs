import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView,
  Platform, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { Mail, Lock, LogIn } from "lucide-react-native";
import { useAuth } from "../../src/contexts/AuthContext";
import { colors } from "../../src/theme/colors";
import { formatError } from "../../src/api/client";

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!email || !password) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/(tabs)");
    } catch (e: any) {
      Alert.alert("Connexion échouée", formatError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrap}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoText}>OC</Text>
            </View>
            <Text style={styles.title}>Oui Connect</Text>
            <Text style={styles.subtitle}>Connectez-vous à votre compte</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputWrap}>
              <Mail size={18} color={colors.textSecondary} />
              <TextInput
                testID="login-email"
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={colors.textDisabled}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>
            <View style={styles.inputWrap}>
              <Lock size={18} color={colors.textSecondary} />
              <TextInput
                testID="login-password"
                style={styles.input}
                placeholder="Mot de passe"
                placeholderTextColor={colors.textDisabled}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <TouchableOpacity
              testID="login-submit"
              style={[styles.btn, loading && { opacity: 0.7 }]}
              onPress={submit}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : (
                <>
                  <LogIn size={18} color="#fff" />
                  <Text style={styles.btnText}>Se connecter</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.linkRow}>
              <Text style={styles.linkMuted}>Pas encore de compte ? </Text>
              <Link href="/(auth)/register" asChild>
                <TouchableOpacity testID="go-to-register">
                  <Text style={styles.link}>Créer un compte</Text>
                </TouchableOpacity>
              </Link>
            </View>

            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>Comptes de démo</Text>
              <Text style={styles.demoLine}>Admin : admin@ouiconnect.africa / Admin@2026</Text>
              <Text style={styles.demoLine}>Vendeur : vendeur@demo.africa / Vendeur@2026</Text>
              <Text style={styles.demoLine}>Relais BF : relais.bf@ouiconnect.africa / Relais@2026</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 24, flexGrow: 1, justifyContent: "center" },
  logoWrap: { alignItems: "center", marginBottom: 40 },
  logoCircle: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
  },
  logoText: { color: "#fff", fontSize: 28, fontWeight: "800" },
  title: { fontSize: 28, fontWeight: "800", color: colors.text },
  subtitle: { marginTop: 4, color: colors.textSecondary, fontSize: 14 },
  form: { gap: 14 },
  inputWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: colors.border, borderRadius: 14,
    backgroundColor: "#fff", paddingHorizontal: 14, paddingVertical: 4,
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: colors.text },
  btn: {
    backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16,
    alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, marginTop: 6,
  },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  linkRow: { flexDirection: "row", justifyContent: "center", marginTop: 6 },
  linkMuted: { color: colors.textSecondary },
  link: { color: colors.primary, fontWeight: "700" },
  demoBox: {
    marginTop: 20, backgroundColor: colors.muted, borderRadius: 12, padding: 14, gap: 4,
  },
  demoTitle: { fontWeight: "700", color: colors.text, marginBottom: 4 },
  demoLine: { color: colors.textSecondary, fontSize: 12 },
});
