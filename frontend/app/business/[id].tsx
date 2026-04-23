import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, MapPin, Phone, MessageCircle, Plus, BadgeCheck } from "lucide-react-native";
import { api } from "../../src/api/client";
import { colors } from "../../src/theme/colors";
import { useCart } from "../../src/contexts/CartContext";

export default function BusinessDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { add } = useCart();
  const [biz, setBiz] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/businesses/${id}`);
        setBiz(data);
      } catch {}
      setLoading(false);
    })();
  }, [id]);

  if (loading) return (
    <SafeAreaView style={styles.safe}><ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} /></SafeAreaView>
  );
  if (!biz) return (
    <SafeAreaView style={styles.safe}><Text style={{ padding: 24 }}>Entreprise introuvable</Text></SafeAreaView>
  );

  function openWA() {
    const num = (biz.whatsapp || "").replace(/[^\d]/g, "");
    const msg = encodeURIComponent(`Bonjour ${biz.name}, je vous contacte via Oui Connect.`);
    api.post(`/businesses/${biz.id}/whatsapp-click`).catch(() => {});
    Linking.openURL(`https://wa.me/${num}?text=${msg}`);
  }
  function call() { Linking.openURL(`tel:${biz.phone}`); }
  function addProduct(p: any) {
    add({
      product_id: p.id, business_id: biz.id, business_name: biz.name,
      business_whatsapp: biz.whatsapp, name: p.name, price: p.price, quantity: 1,
    });
    Alert.alert("Ajouté", `${p.name} ajouté au panier`);
  }

  const initials = biz.name.split(" ").slice(0, 2).map((w: string) => w[0]).join("").toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.hero}>
          <View style={styles.logo}><Text style={styles.logoText}>{initials}</Text></View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={styles.title}>{biz.name}</Text>
            {biz.verified && <BadgeCheck size={20} color={colors.verified} />}
          </View>
          <Text style={styles.sector}>{biz.sector}{!biz.is_formal ? " · Secteur Informel" : ""}</Text>
          {biz.verified && <Text style={styles.verifiedTag}>✓ Membre Vérifié</Text>}
          <View style={styles.locRow}>
            <MapPin size={14} color={colors.textSecondary} />
            <Text style={styles.loc}>{biz.neighborhood ? `${biz.neighborhood}, ` : ""}{biz.city} · {biz.country}</Text>
          </View>
        </View>

        {!!biz.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>À propos</Text>
            <Text style={styles.desc}>{biz.description}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity testID="detail-wa" style={[styles.actionBtn, { backgroundColor: colors.whatsapp }]} onPress={openWA}>
            <MessageCircle size={18} color="#fff" />
            <Text style={styles.actionText}>WhatsApp</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="detail-call" style={[styles.actionBtn, { backgroundColor: colors.primary }]} onPress={call}>
            <Phone size={18} color="#fff" />
            <Text style={styles.actionText}>Appeler</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Catalogue ({biz.products?.length || 0})</Text>
          {(!biz.products || biz.products.length === 0) && (
            <Text style={styles.muted}>Aucun produit pour le moment.</Text>
          )}
          {biz.products?.map((p: any) => (
            <View key={p.id} style={styles.prodRow} testID={`detail-product-${p.id}`}>
              <View style={styles.prodImg}><Text style={{ color: "#fff", fontWeight: "800" }}>{p.name[0]}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.prodName}>{p.name}</Text>
                <Text style={styles.prodDesc} numberOfLines={1}>{p.description}</Text>
                <Text style={styles.prodPrice}>{p.price.toLocaleString()} FCFA</Text>
              </View>
              <TouchableOpacity testID={`detail-add-${p.id}`} style={styles.addBtn} onPress={() => addProduct(p)}>
                <Plus size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { paddingHorizontal: 12, paddingVertical: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  hero: { alignItems: "center", paddingHorizontal: 24, paddingTop: 8, paddingBottom: 20 },
  logo: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  logoText: { color: "#fff", fontSize: 30, fontWeight: "800" },
  title: { fontSize: 24, fontWeight: "800", color: colors.text, textAlign: "center" },
  sector: { color: colors.primary, fontWeight: "700", marginTop: 4 },
  verifiedTag: { marginTop: 4, color: colors.verified, backgroundColor: "#DBEAFE", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, fontWeight: "800", fontSize: 12 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  loc: { color: colors.textSecondary, fontSize: 13 },
  section: { marginHorizontal: 16, marginBottom: 16, backgroundColor: "#fff", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  sectionTitle: { fontWeight: "800", color: colors.text, fontSize: 16, marginBottom: 10 },
  desc: { color: colors.textSecondary, lineHeight: 20 },
  muted: { color: colors.textDisabled, fontStyle: "italic" },
  actions: { flexDirection: "row", gap: 10, marginHorizontal: 16, marginBottom: 16 },
  actionBtn: { flex: 1, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", borderRadius: 12, paddingVertical: 14 },
  actionText: { color: "#fff", fontWeight: "700" },
  prodRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  prodImg: { width: 50, height: 50, borderRadius: 10, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center" },
  prodName: { fontWeight: "700", color: colors.text, fontSize: 14 },
  prodDesc: { color: colors.textSecondary, fontSize: 12 },
  prodPrice: { color: colors.secondary, fontWeight: "800", marginTop: 2 },
  addBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
});
