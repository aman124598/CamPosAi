import * as Haptics from 'expo-haptics';
import { Asset, AssetField, MediaType, Query } from 'expo-media-library';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { COLORS, LAYOUT } from '../utils/constants';

export default function GalleryScreen() {
  const router = useRouter();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  useEffect(() => {
    async function loadPhotos() {
      try {
        setLoading(true);

        // Query the device media library using the brand-new SDK 56 OOP API
        const queryResult = await new Query()
          .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
          .limit(40)
          .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
          .exe();

        if (queryResult) {
          setAssets(queryResult);
        }
      } catch (e) {
        console.warn('Failed to query media library using OOP API, falling back to mock assets for emulators:', e);
        // Fallback mock assets so the UI looks beautiful in emulator environments
        const mockAssets: Asset[] = Array.from({ length: 6 }).map((_, idx) => ({
          id: `mock_${idx}`,
          filename: `mock_pose_${idx}.jpg`,
          uri: `https://picsum.photos/300/400?random=${idx}`,
          mediaType: MediaType.IMAGE,
          width: 300,
          height: 400,
          creationTime: Date.now(),
          modificationTime: Date.now(),
          duration: 0,
        } as any));
        setAssets(mockAssets);
      } finally {
        setLoading(false);
      }
    }

    loadPhotos();
  }, []);

  const handleShare = async (uri: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({
        url: uri,
        message: 'Check out this stunning photo I captured using PoseCraft! 📸✨',
      });
    } catch (e) {
      console.warn('Failed to share:', e);
    }
  };

  const renderPhotoItem = ({ item }: { item: Asset }) => {
    return (
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setSelectedAsset(item);
        }}
        style={({ pressed }) => [
          styles.photoCard,
          pressed && styles.photoCardPressed
        ]}
      >
        <Image source={{ uri: typeof (item as any).uri === 'string' ? (item as any).uri : item.id }} style={styles.photoImage} />
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          style={styles.backBtn}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path
              d="M19 12H5M12 19l-7-7 7-7"
              stroke="#FFFFFF"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>

        <Text style={styles.headerTitle}>Gallery</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* GALLERY CONTENT */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.accentCyan} />
        </View>
      ) : assets.length === 0 ? (
        <View style={styles.centerContainer}>
          <Svg width={64} height={64} viewBox="0 0 24 24" fill="none" opacity={0.4}>
            <Path
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-5-7h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              stroke={COLORS.textSecondary}
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text style={styles.emptyText}>No Photos Yet</Text>
          <Text style={styles.emptySub}>Capture your first strike inside the camera!</Text>
        </View>
      ) : (
        <FlatList
          data={assets}
          renderItem={renderPhotoItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FULLSCREEN ZOOM DIALOG MODULE */}
      {selectedAsset && (
        <View style={styles.fullscreenModal}>
          <Pressable
            onPress={() => setSelectedAsset(null)}
            style={styles.fullscreenBackdrop}
          />
          <View style={styles.fullscreenContent}>
            <Image source={{ uri: typeof (selectedAsset as any).uri === 'string' ? (selectedAsset as any).uri : selectedAsset.id }} style={styles.fullscreenImage} />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setSelectedAsset(null)}
                style={styles.modalBtn}
              >
                <Text style={styles.modalBtnText}>Close</Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  const uriToShare = typeof (selectedAsset as any).uri === 'string' ? (selectedAsset as any).uri : await selectedAsset.getUri();
                  handleShare(uriToShare);
                }}
                style={[styles.modalBtn, styles.shareBtn]}
              >
                <Text style={styles.shareBtnText}>Share Photo</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSpacer: {
    width: 44,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  listContent: {
    padding: 12,
    gap: 12,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    gap: 12,
  },
  photoCard: {
    flex: 1,
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.bgCard,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
  },
  photoCardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  photoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  // Modal Style
  fullscreenModal: {
    ...(StyleSheet.absoluteFill as any),
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenBackdrop: {
    ...(StyleSheet.absoluteFill as any),
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
  },
  fullscreenContent: {
    width: LAYOUT.windowWidth - 48,
    height: LAYOUT.windowHeight * 0.7,
    borderRadius: 24,
    backgroundColor: COLORS.bgPrimary,
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  fullscreenImage: {
    flex: 1,
    resizeMode: 'contain',
    backgroundColor: '#000000',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: COLORS.bgCardDark,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    borderTopWidth: 1,
  },
  modalBtn: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shareBtn: {
    backgroundColor: COLORS.accentCyan,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.bgPrimary,
  },
});
