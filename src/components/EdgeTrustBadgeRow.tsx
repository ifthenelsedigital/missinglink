// src/components/EdgeTrustBadgeRow.tsx
import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { SupplyChainNode } from '../data/indianStocks';
import {
  EDGE_FLAG_REASONS,
  EdgeFlagSummary,
  flagSupplyChainEdge,
} from '../services/splcTrustService';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';

interface EdgeTrustBadgeRowProps {
  focalTicker: string;
  node: SupplyChainNode;
  flagSummary?: EdgeFlagSummary;
  onFlagSubmitted?: (nodeTicker: string, reason: string) => void;
  compact?: boolean;
}

export function EdgeTrustBadgeRow({
  focalTicker,
  node,
  flagSummary,
  onFlagSubmitted,
  compact = false,
}: EdgeTrustBadgeRowProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localFlaggedReason, setLocalFlaggedReason] = useState<string | null>(
    null,
  );

  const confidence: 'High' | 'Medium' | 'Low' =
    node.confidence ??
    (node.weight >= 0.78 ? 'High' : node.weight >= 0.52 ? 'Medium' : 'Low');
  const verified = node.verifiedTicker !== false;
  const reportedDate = node.reportedDate || 'Verified Filing';
  const sourceTitle = node.sourceTitle || 'NSE Corporate Filings';
  const sourceUrl =
    node.sourceUrl ||
    `https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(
      focalTicker,
    )}`;

  const confidenceColor =
    confidence === 'High'
      ? colors.positive
      : confidence === 'Medium'
      ? colors.accent
      : colors.warning;

  const isFlagged = Boolean(localFlaggedReason || (flagSummary && flagSummary.count > 0));
  const totalFlags = flagSummary?.count ?? (localFlaggedReason ? 1 : 0);

  const handleSelectReason = async (reason: string) => {
    setSubmitting(true);
    setLocalFlaggedReason(reason);
    setPickerOpen(false);
    await flagSupplyChainEdge({
      focalTicker,
      nodeTicker: node.ticker,
      role: node.role,
      reason,
      userId: user?.uid,
    });
    setSubmitting(false);
    onFlagSubmitted?.(node.ticker, reason);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.pillRow}>
        <View
          style={[
            styles.pill,
            {
              backgroundColor: verified
                ? 'rgba(5, 150, 105, 0.12)'
                : 'rgba(217, 119, 6, 0.12)',
              borderColor: verified ? colors.positive : colors.warning,
            },
          ]}
        >
          <Ionicons
            name={verified ? 'checkmark-circle' : 'alert-circle-outline'}
            size={11}
            color={verified ? colors.positive : colors.warning}
          />
          <Text
            style={[
              styles.pillText,
              { color: verified ? colors.positive : colors.warning },
            ]}
          >
            {verified ? 'Verified NSE' : 'Unverified Symbol'}
          </Text>
        </View>

        <View
          style={[
            styles.pill,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[styles.dot, { backgroundColor: confidenceColor }]}
          />
          <Text style={[styles.pillText, { color: colors.textPrimary }]}>
            {confidence} Confidence
          </Text>
        </View>

        {!compact && (
          <View
            style={[
              styles.pill,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons
              name="calendar-outline"
              size={11}
              color={colors.textMuted}
            />
            <Text style={[styles.pillText, { color: colors.textSecondary }]}>
              {reportedDate}
            </Text>
          </View>
        )}

        <Pressable
          onPress={() => Linking.openURL(sourceUrl)}
          style={[
            styles.pill,
            {
              backgroundColor: colors.buttonNeutralBg,
              borderWidth: 0,
              maxWidth: 190,
            },
          ]}
        >
          <Ionicons
            name="link-outline"
            size={11}
            color={colors.buttonNeutralText}
          />
          <Text
            style={[styles.pillText, { color: colors.buttonNeutralText }]}
            numberOfLines={1}
          >
            {sourceTitle}
          </Text>
        </Pressable>

        {isFlagged && (
          <View
            style={[
              styles.pill,
              {
                backgroundColor: 'rgba(220, 38, 38, 0.12)',
                borderColor: colors.negative,
              },
            ]}
          >
            <Ionicons name="flag" size={10} color={colors.negative} />
            <Text style={[styles.pillText, { color: colors.negative }]}>
              Flagged ({totalFlags})
            </Text>
          </View>
        )}

        <Pressable
          onPress={() => setPickerOpen((o) => !o)}
          disabled={submitting}
          style={[
            styles.pill,
            {
              backgroundColor: pickerOpen
                ? colors.buttonSecondaryBg
                : colors.buttonNeutralBg,
              borderWidth: 0,
            },
          ]}
        >
          <Ionicons
            name="flag-outline"
            size={11}
            color={
              pickerOpen ? colors.buttonSecondaryText : colors.buttonNeutralText
            }
          />
          <Text
            style={[
              styles.pillText,
              {
                color: pickerOpen
                  ? colors.buttonSecondaryText
                  : colors.buttonNeutralText,
              },
            ]}
          >
            {localFlaggedReason ? 'Flagged' : 'Flag link'}
          </Text>
        </Pressable>
      </View>

      {localFlaggedReason && (
        <Text style={[styles.feedbackText, { color: colors.textMuted }]}>
          Reported as &quot;{localFlaggedReason}&quot; for verification.
        </Text>
      )}

      {!localFlaggedReason && flagSummary && flagSummary.count > 0 && (
        <Text style={[styles.feedbackText, { color: colors.warning }]}>
          Community flag: {flagSummary.latestReason}
        </Text>
      )}

      {pickerOpen && (
        <View
          style={[
            styles.reasonBox,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.reasonHeader, { color: colors.textSecondary }]}>
            Why is {node.ticker} inaccurate?
          </Text>
          <View style={styles.reasonGrid}>
            {EDGE_FLAG_REASONS.map((reason) => (
              <Pressable
                key={reason}
                onPress={() => handleSelectReason(reason)}
                style={[
                  styles.reasonChip,
                  {
                    backgroundColor: colors.buttonNeutralBg,
                    borderWidth: 0,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.reasonChipText,
                    { color: colors.buttonNeutralText },
                  ]}
                >
                  {reason}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    gap: 6,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10.5,
  },
  feedbackText: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
  },
  reasonBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  reasonHeader: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  reasonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reasonChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  reasonChipText: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
  },
});
