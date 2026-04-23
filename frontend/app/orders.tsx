import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, MessageCircle } from "lucide-react-native";
import { api } from "../src/api/client";
import { colors } from "../src/theme/colors";

export default function Orders() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/my/orders");
        setItems(data);
      } catch {}
      setLoading(false);
    })();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Mes commandes</Text>
        <View style={{ width: 40 }} />
      </View>
      {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
          {items.length === 0 ? <Text style={styles.empty}>Aucune commande</Text> :
            items.map((o) => (
              <View key={o.id} style={styles.card} testID={`order-${o.id}`}>
                <View style={styles.row}>
                  <Text style={styles.orderId}>#{o.id}</Text>
                  <Text style={styles.status}>{o.status}</Text>
                </View>
                <Text style={styles.muted}>{new Date(o.created_at).toLocaleString("fr-FR")}</Text>
                <Text style={styles.total}>{o.total.toLocaleString()} FCFA · {o.payment_method}</Text>
                {o.items.map((it: any, idx: number) => (
                  <Text key={idx} style={styles.item}>• {it.quantity}x {it.name}</Text>
                ))}
                <TouchableOpacity style={styles.waBtn} onPress={() => Linking.openURL(o.whatsapp_url)}>
                  <MessageCircle size={16} color="#fff" />
                  <Text style={styles.waText}>Rouvrir WhatsApp</Text>
                </TouchableOpacity>
              </View>
            ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  empty: { textAlign: "center", color: colors.textDisabled, padding: 40 },
  card: { backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 4 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontWeight: "800", color: colors.text, fontSize: 16 },
  status: { fontSize: 11, fontWeight: "700", color: colors.warning, backgroundColor: "#FEF3E6", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, textTransform: "uppercase" },
  muted: { color: colors.textSecondary, fontSize: 12 },
  total: { fontWeight: "700", color: colors.secondary, marginTop: 4 },
  item: { color: colors.textSecondary, fontSize: 13 },
  waBtn: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.whatsapp, borderRadius: 10, paddingVertical: 10, marginTop: 8 },
  waText: { color: "#fff", fontWeight: "700" },
});
