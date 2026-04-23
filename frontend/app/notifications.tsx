import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Bell, Megaphone, Tag, Calendar } from "lucide-react-native";
import { api } from "../src/api/client";
import { colors } from "../src/theme/colors";

const ICONS: Record<string, any> = {
  recruitment: Megaphone, promo: Tag, event: Calendar, system: Bell,
};

export default function Notifications() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/notifications");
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
        <Text style={styles.title}>Notifications</Text>
        <View style={{ width: 40 }} />
      </View>
      {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
          {items.length === 0 ? <Text style={styles.empty}>Aucune notification</Text> :
            items.map((n) => {
              const Icon = ICONS[n.type] || Bell;
              return (
                <View key={n.id} style={styles.card} testID={`notif-${n.id}`}>
                  <View style={styles.iconCircle}><Icon size={18} color="#fff" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{n.title}</Text>
                    <Text style={styles.cardBody}>{n.body}</Text>
                    <Text style={styles.cardDate}>{new Date(n.created_at).toLocaleDateString("fr-FR")}</Text>
                  </View>
                </View>
              );
            })}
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
  card: { flexDirection: "row", gap: 12, backgroundColor: "#fff", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border },
  iconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontWeight: "800", color: colors.text },
  cardBody: { color: colors.textSecondary, marginTop: 2, fontSize: 13 },
  cardDate: { color: colors.textDisabled, fontSize: 11, marginTop: 4 },
});
