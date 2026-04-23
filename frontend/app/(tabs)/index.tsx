import { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ScrollView,
  ActivityIndicator, RefreshControl, Linking, Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Search, MapPin, MessageCircle, Store, Bell, Map as MapIcon, BadgeCheck } from "lucide-react-native";
import { api } from "../../src/api/client";
import { colors } from "../../src/theme/colors";
import { useAuth } from "../../src/contexts/AuthContext";

const COUNTRIES = [
  { code: "", name: "Tous", flag: "🌍" },
  { code: "BF", name: "Burkina", flag: "🇧🇫" },
  { code: "SN", name: "Sénégal", flag: "🇸🇳" },
  { code: "NE", name: "Niger", flag: "🇳🇪" },
];

export default function Directory() {
  const router = useRouter();
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const [sector, setSector] = useState("");

  async function fetchData() {
    try {
      const params: any = {};
      if (q) params.q = q;
      if (country) params.country = country;
      if (sector) params.sector = sector;
      const [b, s] = await Promise.all([
        api.get("/businesses", { params }),
        sectors.length ? Promise.resolve({ data: sectors }) : api.get("/meta/sectors"),
      ]);
      setBusinesses(b.data);
      if (!sectors.length) setSectors(s.data);
    } catch (e) {
      console.log("Fetch error", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { fetchData(); }, [country, sector]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [q, country, sector]);

  function openWhatsApp(num: string, bizName: string, bizId: string) {
    const clean = (num || "").replace(/[^\d]/g, "");
    const msg = encodeURIComponent(`Bonjour ${bizName}, je vous ai trouvé sur Oui Connect.`);
    api.post(`/businesses/${bizId}/whatsapp-click`).catch(() => {});
    Linking.openURL(`https://wa.me/${clean}?text=${msg}`);
  }

  function renderBusiness({ item }: any) {
    const initials = item.name.split(" ").slice(0, 2).map((w: string) => w[0]).join("").toUpperCase();
    return (
      <TouchableOpacity
        testID={`biz-card-${item.id}`}
        style={styles.card}
        onPress={() => router.push(`/business/${item.id}`)}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoInitials}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
              {item.verified && <BadgeCheck size={16} color={colors.verified} />}
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.sectorBadge}>{item.sector}</Text>
              {!item.is_formal && <Text style={styles.informalBadge}>Informel</Text>}
              {item.verified && <Text style={styles.verifiedBadge}>✓ Vérifié</Text>}
            </View>
          </View>
        </View>
        {!!item.description && <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>}
        <View style={styles.cardFooter}>
          <View style={styles.locationRow}>
            <MapPin size={14} color={colors.textSecondary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {item.neighborhood ? `${item.neighborhood}, ` : ""}{item.city} · {item.country}
            </Text>
          </View>
          <TouchableOpacity
            testID={`whatsapp-${item.id}`}
            style={styles.waBtn}
            onPress={(e) => { e.stopPropagation?.(); openWhatsApp(item.whatsapp, item.name, item.id); }}
          >
            <MessageCircle size={14} color="#fff" />
            <Text style={styles.waBtnText}>WhatsApp</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Image source={require("../../assets/images/logo.png")} style={styles.headerLogo} />
          <View>
            <Text style={styles.hello}>Bonjour {user?.name?.split(" ")[0] || ""} 👋</Text>
            <Text style={styles.title}>Découvrir</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity testID="map-btn" onPress={() => router.push("/map")} style={styles.bellBtn}>
            <MapIcon size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity testID="notif-btn" onPress={() => router.push("/notifications")} style={styles.bellBtn}>
            <Bell size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <Search size={18} color={colors.textSecondary} />
        <TextInput
          testID="search-input"
          placeholder="Nom, secteur, produit..."
          placeholderTextColor={colors.textDisabled}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={fetchData}
          returnKeyType="search"
          style={styles.searchInput}
        />
        <TouchableOpacity testID="search-btn" onPress={fetchData}>
          <Text style={styles.searchGo}>OK</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {COUNTRIES.map((c) => (
          <TouchableOpacity
            key={c.code || "all"}
            testID={`filter-country-${c.code || "all"}`}
            style={[styles.chip, country === c.code && styles.chipActive]}
            onPress={() => setCountry(c.code)}
          >
            <Text style={styles.chipFlag}>{c.flag}</Text>
            <Text style={[styles.chipText, country === c.code && styles.chipTextActive]}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        <TouchableOpacity
          style={[styles.chipSm, !sector && styles.chipSmActive]}
          onPress={() => setSector("")}
          testID="filter-sector-all"
        >
          <Text style={[styles.chipSmText, !sector && { color: "#fff" }]}>Tous secteurs</Text>
        </TouchableOpacity>
        {sectors.map((s) => (
          <TouchableOpacity
            key={s}
            testID={`filter-sector-${s}`}
            style={[styles.chipSm, sector === s && styles.chipSmActive]}
            onPress={() => setSector(sector === s ? "" : s)}
          >
            <Text style={[styles.chipSmText, sector === s && { color: "#fff" }]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          testID="directory-list"
          data={businesses}
          keyExtractor={(item) => item.id}
          renderItem={renderBusiness}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Store size={40} color={colors.textDisabled} />
              <Text style={styles.emptyText}>Aucune entreprise trouvée</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, paddingBottom: 8 },
  headerLogo: { width: 40, height: 40, borderRadius: 8, resizeMode: "contain" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedBadge: { fontSize: 11, color: colors.verified, backgroundColor: "#DBEAFE", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontWeight: "700" },
  hello: { color: colors.textSecondary, fontSize: 13 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  bellBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 16, backgroundColor: "#fff",
    borderRadius: 14, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.text },
  searchGo: { color: colors.primary, fontWeight: "700" },
  chipsRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: "row" },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: "#fff", borderRadius: 999, borderWidth: 1, borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipFlag: { fontSize: 14 },
  chipText: { fontWeight: "600", color: colors.text, fontSize: 13 },
  chipTextActive: { color: "#fff" },
  chipSm: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border,
  },
  chipSmActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipSmText: { fontSize: 12, fontWeight: "600", color: colors.text },
  card: {
    backgroundColor: "#fff", borderRadius: 16, padding: 14, marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  logoCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  logoInitials: { color: "#fff", fontWeight: "800", fontSize: 16 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  metaRow: { flexDirection: "row", gap: 6, marginTop: 4, flexWrap: "wrap" },
  sectorBadge: { fontSize: 11, color: colors.primary, backgroundColor: colors.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontWeight: "600" },
  informalBadge: { fontSize: 11, color: colors.warning, backgroundColor: "#FEF3E6", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontWeight: "600" },
  desc: { marginTop: 8, color: colors.textSecondary, fontSize: 13 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4, flex: 1 },
  locationText: { color: colors.textSecondary, fontSize: 12 },
  waBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: colors.whatsapp, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
  },
  waBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  empty: { alignItems: "center", justifyContent: "center", padding: 40, gap: 10 },
  emptyText: { color: colors.textDisabled },
});
