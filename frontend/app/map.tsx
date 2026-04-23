import { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { api } from "../src/api/client";
import { colors } from "../src/theme/colors";

const COUNTRIES: { code: ""; name: string; flag: string }[] | any = [
  { code: "", name: "Tous", flag: "🌍", center: [13.5, -1.5], zoom: 5 },
  { code: "BF", name: "Burkina", flag: "🇧🇫", center: [12.37, -1.52], zoom: 10 },
  { code: "SN", name: "Sénégal", flag: "🇸🇳", center: [14.69, -17.44], zoom: 10 },
  { code: "NE", name: "Niger", flag: "🇳🇪", center: [13.51, 2.11], zoom: 10 },
];

export default function MapScreen() {
  const router = useRouter();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [country, setCountry] = useState<any>(COUNTRIES[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const params: any = {};
        if (country.code) params.country = country.code;
        const { data } = await api.get("/businesses", { params });
        setBusinesses(data.filter((b: any) => b.latitude && b.longitude));
      } catch {}
      setLoading(false);
    })();
  }, [country]);

  const markers = businesses
    .map((b) => {
      const title = b.name.replace(/'/g, "&#39;");
      const color = b.verified ? "#2563EB" : (b.is_formal ? colors.primary : colors.warning);
      return `L.circleMarker([${b.latitude}, ${b.longitude}], {radius: 10, fillColor: "${color}", color: "#fff", weight: 2, fillOpacity: 0.9})
        .addTo(map)
        .bindPopup('<b>${title}</b><br/>${b.sector}<br/>${b.city} ${b.country}${b.verified ? '<br/><b style=\\"color:#2563EB\\">✓ Vérifié</b>' : ''}');`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{height:100%;margin:0;padding:0;background:#FAFAFA}</style>
</head><body><div id="map"></div>
<script>
var map = L.map('map').setView([${country.center[0]}, ${country.center[1]}], ${country.zoom});
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
${markers}
</script></body></html>`;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Carte</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {COUNTRIES.map((c: any) => (
          <TouchableOpacity
            key={c.code || "all"}
            testID={`map-filter-${c.code || "all"}`}
            style={[styles.chip, country.code === c.code && styles.chipActive]}
            onPress={() => setCountry(c)}
          >
            <Text>{c.flag}</Text>
            <Text style={[styles.chipText, country.code === c.code && { color: "#fff" }]}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.legend}>
        <View style={styles.legendRow}><View style={[styles.dot, { backgroundColor: colors.verified }]} /><Text style={styles.legendText}>Vérifié</Text></View>
        <View style={styles.legendRow}><View style={[styles.dot, { backgroundColor: colors.primary }]} /><Text style={styles.legendText}>Formel</Text></View>
        <View style={styles.legendRow}><View style={[styles.dot, { backgroundColor: colors.warning }]} /><Text style={styles.legendText}>Informel</Text></View>
        <Text style={styles.count}>{businesses.length} points</Text>
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <WebView
          testID="map-webview"
          originWhitelist={["*"]}
          source={{ html }}
          style={{ flex: 1 }}
          javaScriptEnabled
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  chips: { paddingHorizontal: 12, paddingBottom: 8, gap: 8, flexDirection: "row" },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: "#fff", borderRadius: 999, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontWeight: "600", color: colors.text, fontSize: 13 },
  legend: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 8, gap: 16, alignItems: "center", flexWrap: "wrap" },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: colors.textSecondary },
  count: { marginLeft: "auto", fontWeight: "700", color: colors.text, fontSize: 12 },
});
