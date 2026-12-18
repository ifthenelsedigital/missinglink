import React, { useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrokerId, usePortfolio } from '../context/PortfolioContext';
import { IndianStock } from '../data/indianStocks';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

export const BROKER_LABELS: Record<BrokerId, string> = {
  angelone: 'Angel One',
  zerodha: 'Zerodha',
  groww: 'Groww',
  upstox: 'Upstox',
  dhan: 'Dhan',
};

interface BrokerOption {
  id: BrokerId;
  name: string;
  tagline: string;
  badge: string;
  copiesTicker?: boolean;
  buildUrl: (stock: IndianStock) => string;
}

const BROKERS: BrokerOption[] = [
  {
    id: 'angelone',
    name: 'Angel One',
    tagline: 'Open directly on Angel One stock search',
    badge: 'Direct Search',
    buildUrl: (stock) =>
      `https://www.angelone.in/search?q=${encodeURIComponent(stock.ticker)}`,
  },
  {
    id: 'zerodha',
    name: 'Zerodha Kite',
    tagline: 'Copies ticker and opens Kite terminal',
    badge: 'Active Traders',
    copiesTicker: true,
    buildUrl: () => 'https://kite.zerodha.com/',
  },
  {
    id: 'groww',
    name: 'Groww',
    tagline: 'Search and place order via Groww',
    badge: 'Direct Search',
    buildUrl: (stock) =>
      `https://groww.in/search?q=${encodeURIComponent(stock.name)}`,
  },
  {
    id: 'upstox',
    name: 'Upstox',
    tagline: 'Copies ticker and opens Upstox platform',
    badge: 'Fast Execution',
    copiesTicker: true,
    buildUrl: () => 'https://upstox.com/stocks/',
  },
  {
    id: 'dhan',
    name: 'Dhan',
    tagline: 'Copies ticker and opens Dhan web terminal',
    badge: 'Charts + Orders',
    copiesTicker: true,
    buildUrl: () => 'https://web.dhan.co/',
  },
];

interface BrokerTradeSheetProps {
  visible: boolean;
  stock: IndianStock;
  onClose: () => void;
}

export function BrokerTradeSheet({
  visible,
  stock,
  onClose,
}: BrokerTradeSheetProps) {
  const { colors, isDark } = useTheme();
  const { preferredBroker, setPreferredBroker } = usePortfolio();
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const orderedBrokers = useMemo(() => {
    if (!preferredBroker) return BROKERS;
    const pinned = BROKERS.find((b) => b.id === preferredBroker);
    const others = BROKERS.filter((b) => b.id !== preferredBroker);
    return pinned ? [pinned, ...others] : BROKERS;
  }, [preferredBroker]);

  const handleOpenBroker = async (broker: BrokerOption) => {
    if (
      broker.copiesTicker &&
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard?.writeText
    ) {
      try {
        await navigator.clipboard.writeText(stock.ticker);
        setCopiedNotice(`${stock.ticker} copied for ${broker.name}`);
      } catch {
        // Clipboard permission optional
      }
    }

    const url = broker.buildUrl(stock);
    try {
      await Linking.openURL(url);
    } catch {
      // Ignore if environment blocks external links
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.borderHighlight }]} />

          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                Trade {stock.ticker} via Your Broker
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {stock.name} · {stock.exchange} · {stock.sector}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[
                styles.closeButton,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.closeText, { color: colors.textSecondary }]}>
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.helperText, { color: colors.textMuted }]}>
            Missing Link is a research &amp; supply-chain platform. Orders execute
            directly inside your SEBI-registered broker.
            {copiedNotice ? ` (${copiedNotice})` : ''}
          </Text>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {orderedBrokers.map((broker) => {
              const isDefault = broker.id === preferredBroker;
              return (
                <View
                  key={broker.id}
                  style={[
                    styles.brokerRow,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: isDefault ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => handleOpenBroker(broker)}
                    activeOpacity={0.78}
                    style={styles.brokerMainTap}
                  >
                    <View style={styles.brokerLeft}>
                      <View style={styles.brokerTitleRow}>
                        <Text
                          style={[
                            styles.brokerName,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {broker.name}
                        </Text>
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor: isDark
                                ? 'rgba(20, 184, 166, 0.16)'
                                : 'rgba(13, 148, 136, 0.12)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.badgeText,
                              { color: colors.accentBright },
                            ]}
                          >
                            {isDefault ? 'Default' : broker.badge}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.brokerTagline,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {broker.tagline}
                      </Text>
                    </View>

                    <Text
                      style={[styles.arrowText, { color: colors.accentBright }]}
                    >
                      Open ↗
                    </Text>
                  </TouchableOpacity>

                  <Pressable
                    onPress={() =>
                      setPreferredBroker(isDefault ? null : broker.id)
                    }
                    accessibilityLabel={
                      isDefault
                        ? `Unpin ${broker.name} as default broker`
                        : `Pin ${broker.name} as default broker`
                    }
                    style={[
                      styles.pinBtn,
                      {
                        borderWidth: 0,
                        backgroundColor: isDefault
                          ? colors.accent
                          : colors.buttonNeutralBg,
                      },
                    ]}
                  >
                    <Ionicons
                      name={isDefault ? 'star' : 'star-outline'}
                      size={14}
                      color={
                        isDefault
                          ? isDark
                            ? '#041918'
                            : '#FFFFFF'
                          : colors.buttonNeutralText
                      }
                    />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.disclaimerBox,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.disclaimerText, { color: colors.textMuted }]}>
              For informational &amp; research purposes only. Missing Link does not
              execute orders, hold user funds, or provide SEBI-registered investment
              advice.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 10, 10, 0.65)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '82%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 19,
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: 13,
    marginTop: 2,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 15,
    fontWeight: '600',
  },
  helperText: {
    fontFamily: FontFamily.regular,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 10,
    marginBottom: 14,
  },
  listScroll: {
    maxHeight: 340,
  },
  listContent: {
    gap: 10,
    paddingBottom: 6,
  },
  brokerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  brokerMainTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pinBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brokerLeft: {
    flex: 1,
  },
  brokerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brokerName: {
    fontFamily: FontFamily.semiBold,
    fontSize: 15,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: FontFamily.medium,
    fontSize: 10.5,
  },
  brokerTagline: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    marginTop: 3,
  },
  arrowText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 13,
  },
  disclaimerBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  disclaimerText: {
    fontFamily: FontFamily.regular,
    fontSize: 11.5,
    lineHeight: 16,
  },
});
