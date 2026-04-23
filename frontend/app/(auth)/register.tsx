import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView,
  Platform, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { User, Mail, Lock, Phone, Store, UserCircle2 } from "lucide-react-native";
import { useAuth } from "../../src/contexts/AuthContext";
import { colors } from "../../src/theme/colors";
import { formatError } from "../../src/api/client";

const COUNTRIES = [
  { code: "BF", name: "Burkina Faso", flag: "🇧🇫" },
  { code: "SN", name: "Sénégal", flag: "🇸🇳" },
  { code: "NE", name: "Niger", flag: "🇳🇪" },
];

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"membre" | "vendeur">("membre");
  const [country, setCountry] = useState<"BF" | "SN" | "NE">("BF");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name || !email || !password) {
      Alert.alert("Erreur", "Veuillez remplir les champs obligatoires.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Erreur", "Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setLoading(true);
    try {
      await register({ name, email: email.trim(), phone, password, role, country });
      router.replace("/(tabs)");
    } catch (e: any) {
      Alert.alert("Inscription échouée", formatError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Créer un compte</Text>
          <Text style={styles.subtitle}>Rejoignez l'annuaire et la marketplace</Text>

          <View style={styles.roleRow}>
            <TouchableOpacity
              testID="role-membre"
              style={[styles.roleCard, role === "membre" && styles.roleCardActive]}
              onPress={() => setRole("membre")}
            >
              <UserCircle2 size={26} color={role === "membre" ? colors.primary : colors.textSecondary} />
              <Text style={[styles.roleText, role === "membre" && styles.roleTextActive]}>Membre</Text>
              <Text style={styles.roleDesc}>Explorer et acheter</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="role-vendeur"
              style={[styles.roleCard, role === "vendeur" && styles.roleCardActive]}
              onPress={() => setRole("vendeur")}
            >
              <Store size={26} color={role === "vendeur" ? colors.primary : colors.textSecondary} />
              <Text style={[styles.roleText, role === "vendeur" && styles.roleTextActive]}>Vendeur</Text>
              <Text style={styles.roleDesc}>Créer mon profil</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.countryRow}>
            {COUNTRIES.map((c) => (
              <TouchableOpacity
                key={c.code}
                testID={`country-${c.code}`}
                style={[styles.countryChip, country === c.code && styles.countryChipActive]}
                onPress={() => setCountry(c.code as any)}
              >
                <Text style={styles.countryFlag}>{c.flag}</Text>
                <Text style={[styles.countryName, country === c.code && { color: "#fff" }]}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.inputWrap}>
            <User size={18} color={colors.textSecondary} />
            <TextInput testID="reg-name" style={styles.input} placeholder="Nom complet" placeholderTextColor={colors.textDisabled} value={name} onChangeText={setName} />
          </View>
          <View style={styles.inputWrap}>
            <Mail size={18} color={colors.textSecondary} />
            <TextInput testID="reg-email" style={styles.input} placeholder="Email" placeholderTextColor={colors.textDisabled} keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
          </View>
          <View style={styles.inputWrap}>
            <Phone size={18} color={colors.textSecondary} />
            <TextInput testID="reg-phone" style={styles.input} placeholder="Téléphone (WhatsApp)" placeholderTextColor={colors.textDisabled} keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
          </View>
          <View style={styles.inputWrap}>
            <Lock size={18} color={colors.textSecondary} />
            <TextInput testID="reg-password" style={styles.input} placeholder="Mot de passe (min. 6)" placeholderTextColor={colors.textDisabled} secureTextEntry value={password} onChangeText={setPassword} />
          </View>

          <TouchableOpacity testID="reg-submit" style={[styles.btn, loading && { opacity: 0.7 }]} onPress={submit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>S'inscrire</Text>}
          </TouchableOpacity>

          <View style={styles.linkRow}>
            <Text style={styles.linkMuted}>Déjà un compte ? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity testID="go-to-login">
                <Text style={styles.link}>Se connecter</Text>
              </TouchableOpacity>
            </Link>
          </View>

          {role === "vendeur" && (
            <Text style={styles.note}>
              ℹ️ Les comptes vendeurs doivent être validés par un Relais Local avant publication.
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 24, paddingTop: 16, gap: 12 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  subtitle: { color: colors.textSecondary, marginBottom: 12 },
  roleRow: { flexDirection: "row", gap: 12, marginBottom: 4 },
  roleCard: {
    flex: 1, borderRadius: 16, borderWidth: 2, borderColor: colors.border,
    padding: 16, alignItems: "center", gap: 6, backgroundColor: "#fff",
  },
  roleCardActive: { borderColor: colors.primary, backgroundColor: "#ECFDF5" },
  roleText: { fontWeight: "700", color: colors.text },
  roleTextActive: { color: colors.primary },
  roleDesc: { fontSize: 12, color: colors.textSecondary },
  countryRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  countryChip: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 6, justifyContent: "center",
    paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff",
  },
  countryChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  countryFlag: { fontSize: 16 },
  countryName: { fontSize: 12, fontWeight: "600", color: colors.text },
  inputWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderColor: colors.border, borderRadius: 14,
    backgroundColor: "#fff", paddingHorizontal: 14,
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: colors.text },
  btn: {
    backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 16,
    alignItems: "center", marginTop: 8,
  },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  linkRow: { flexDirection: "row", justifyContent: "center", marginTop: 6 },
  linkMuted: { color: colors.textSecondary },
  link: { color: colors.primary, fontWeight: "700" },
  note: { marginTop: 8, fontSize: 12, color: colors.textSecondary, textAlign: "center", fontStyle: "italic" },
});
