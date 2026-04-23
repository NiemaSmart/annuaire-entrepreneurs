import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LogOut, Store, Shield, Bell, ShoppingBag, User } from "lucide-react-native";
import { useAuth } from "../../src/contexts/AuthContext";
import { colors } from "../../src/theme/colors";

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin Central",
  relais: "Relais Local",
  vendeur: "Vendeur",
  membre: "Membre",
};

const COUNTRY: Record<string, string> = {
  BF: "🇧🇫 Burkina Faso",
  SN: "🇸🇳 Sénégal",
  NE: "🇳🇪 Niger",
};

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    Alert.alert("Déconnexion", "Voulez-vous vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Se déconnecter", style: "destructive", onPress: async () => {
          await logout();
          router.replace("/(auth)/login");
        }
      },
    ]);
  }

  const initial = user?.name?.[0]?.toUpperCase() || "U";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.badges}>
            <Text style={styles.roleBadge}>{ROLE_LABEL[user?.role || "membre"]}</Text>
            <Text style={styles.countryBadge}>{COUNTRY[user?.country || "BF"]}</Text>
          </View>
        </View>

        <View style={styles.list}>
          {(user?.role === "vendeur" || user?.role === "admin") && (
            <TouchableOpacity testID="goto-seller" style={styles.item} onPress={() => router.push("/seller/dashboard")}>
              <Store size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>Espace Vendeur</Text>
                <Text style={styles.itemDesc}>Gérer mes entreprises & produits</Text>
              </View>
            </TouchableOpacity>
          )}

          {(user?.role === "admin" || user?.role === "relais") && (
            <TouchableOpacity testID="goto-admin" style={styles.item} onPress={() => router.push("/admin/dashboard")}>
              <Shield size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>Modération</Text>
                <Text style={styles.itemDesc}>Valider les inscriptions et fiches</Text>
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity testID="goto-orders" style={styles.item} onPress={() => router.push("/orders")}>
            <ShoppingBag size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Mes commandes</Text>
              <Text style={styles.itemDesc}>Historique des achats</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity testID="goto-notif" style={styles.item} onPress={() => router.push("/notifications")}>
            <Bell size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Notifications</Text>
              <Text style={styles.itemDesc}>Alertes de proximité</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity testID="goto-subs" style={styles.item} onPress={() => router.push("/subscriptions")}>
            <Bell size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>Mes alertes</Text>
              <Text style={styles.itemDesc}>S'abonner par quartier ou secteur</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity testID="logout-btn" style={[styles.item, styles.logout]} onPress={handleLogout}>
            <LogOut size={22} color={colors.error} />
            <Text style={[styles.itemTitle, { color: colors.error }]}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { alignItems: "center", padding: 24, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: colors.border },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarText: { color: "#fff", fontSize: 32, fontWeight: "800" },
  name: { fontSize: 20, fontWeight: "800", color: colors.text },
  email: { color: colors.textSecondary, marginTop: 2 },
  badges: { flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap", justifyContent: "center" },
  roleBadge: { backgroundColor: "#FEEEEE", color: colors.primary, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, fontWeight: "700", fontSize: 12 },
  countryBadge: { backgroundColor: colors.muted, color: colors.text, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, fontWeight: "600", fontSize: 12 },
  list: { padding: 16, gap: 10 },
  item: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#fff", borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border },
  itemTitle: { fontWeight: "700", color: colors.text, fontSize: 15 },
  itemDesc: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  logout: { borderColor: "#FEE2E2" },
});
