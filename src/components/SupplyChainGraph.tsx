// src/components/SupplyChainGraph.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  IndianStock,
  SupplyChainNode,
} from '../data/indianStocks';
import { MLPalette } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';
import { FontFamily } from '../theme/typography';
import { StockLogo } from './StockLogo';

export type RoleFilter = 'All' | 'Supplier' | 'Customer' | 'Peer';

interface Point {
  x: number;
  y: number;
}

interface EdgeSpec {
  node: SupplyChainNode;
  p0: Point;
  p1: Point;
  p2: Point;
  p3: Point;
  color: string;
}

function cubicBezierAt(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  t: number
): Point {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function roleColor(role: SupplyChainNode['role'], colors: MLPalette): string {
  switch (role) {
    case 'Supplier':
      return colors.nodeSupplier;
    case 'Customer':
      return colors.nodeCustomer;
    default:
      return colors.nodeCompetitor;
  }
}

export function SupplyChainGraph({
  stock,
  roleFilter = 'All',
  selectedTicker,
  onNodeTap,
  onCenterTap,
  height = 350,
  showZoomControls = false,
}: {
  stock: IndianStock;
  roleFilter?: RoleFilter;
  selectedTicker?: string | null;
  onNodeTap?: (node: SupplyChainNode) => void;
  onCenterTap?: () => void;
  height?: number;
  showZoomControls?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const [containerWidth, setContainerWidth] = useState(560);
  const [zoom, setZoom] = useState(1);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const start = Date.now();
    const tick = () => {
      const elapsed = (Date.now() - start) % 4000;
      setPhase(elapsed / 4000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const filtered = useMemo(
    () =>
      roleFilter === 'All'
        ? stock.supplyChain
        : stock.supplyChain.filter((n) => n.role === roleFilter),
    [stock.supplyChain, roleFilter]
  );

  const suppliers = useMemo(
    () => filtered.filter((n) => n.role === 'Supplier'),
    [filtered]
  );
  const rightNodes = useMemo(
    () => filtered.filter((n) => n.role !== 'Supplier'),
    [filtered]
  );

  const maxSide = Math.max(suppliers.length, rightNodes.length, 1);
  const baseHeight = Math.max(height, maxSide * 74 + 74);
  const baseWidth = showZoomControls
    ? Math.max(containerWidth, 560)
    : Math.max(containerWidth, 320);

  const canvasW = baseWidth * zoom;
  const canvasH = baseHeight * zoom;

  const isCompact = canvasW < 470;
  const sideCardW = isCompact
    ? Math.max(106, canvasW * 0.29)
    : Math.min(184, canvasW * 0.3);
  const centerCardW = isCompact
    ? Math.max(104, canvasW * 0.28)
    : Math.min(164, canvasW * 0.26);
  const sideCardH = 60;
  const centerCardH = 88;

  const leftCenterX = sideCardW * 0.5 + (isCompact ? 8 : 20);
  const rightCenterX = canvasW - sideCardW * 0.5 - (isCompact ? 8 : 20);
  const centerPt: Point = { x: canvasW * 0.5, y: canvasH * 0.54 };

  const distributeY = (count: number, x: number): Point[] => {
    if (count === 0) return [];
    const topOffset = 48;
    const usableH = canvasH - topOffset - 22;
    if (count === 1) return [{ x, y: topOffset + usableH * 0.5 }];
    const step = usableH / count;
    return Array.from({ length: count }, (_, i) => ({
      x,
      y: topOffset + step * (i + 0.5),
    }));
  };

  const supplierPositions = distributeY(suppliers.length, leftCenterX);
  const rightPositions = distributeY(rightNodes.length, rightCenterX);

  const edges: EdgeSpec[] = [
    ...suppliers.map((node, i) => {
      const from: Point = {
        x: supplierPositions[i].x + sideCardW * 0.5,
        y: supplierPositions[i].y,
      };
      const to: Point = {
        x: centerPt.x - centerCardW * 0.5,
        y: centerPt.y,
      };
      const midX = (from.x + to.x) * 0.5;
      return {
        node,
        p0: from,
        p1: { x: midX, y: from.y },
        p2: { x: midX, y: to.y },
        p3: to,
        color: roleColor(node.role, colors),
      };
    }),
    ...rightNodes.map((node, i) => {
      const from: Point = {
        x: centerPt.x + centerCardW * 0.5,
        y: centerPt.y,
      };
      const to: Point = {
        x: rightPositions[i].x - sideCardW * 0.5,
        y: rightPositions[i].y,
      };
      const midX = (from.x + to.x) * 0.5;
      return {
        node,
        p0: from,
        p1: { x: midX, y: from.y },
        p2: { x: midX, y: to.y },
        p3: to,
        color: roleColor(node.role, colors),
      };
    }),
  ];

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - containerWidth) > 2) {
      setContainerWidth(w);
    }
  };

  const centerTextColor = isDark ? '#041918' : '#FFFFFF';

  const canvasNode = (
    <View style={{ width: canvasW, height: canvasH, position: 'relative' }}>
      {/* Zone labels */}
      <Text
        style={[
          styles.zoneLabel,
          { left: isCompact ? 10 : 20, top: 12, color: colors.nodeSupplier },
        ]}
      >
        Suppliers
      </Text>
      <Text
        style={[
          styles.zoneLabel,
          { right: isCompact ? 10 : 20, top: 12, color: colors.nodeCustomer },
        ]}
      >
        Customers & Peers
      </Text>

      {/* Curved Bezier supply lines + animated directional flow beads */}
      <Svg
        width={canvasW}
        height={canvasH}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {edges.map((edge, idx) => {
          const isSelected = selectedTicker === edge.node.ticker;
          const hasSelection = Boolean(selectedTicker);
          const lineAlpha = isSelected ? 0.92 : hasSelection ? 0.2 : 0.48;
          const strokeW =
            (1.3 + edge.node.weight * 1.1) * (isSelected ? 1.35 : 1);
          const d = `M ${edge.p0.x} ${edge.p0.y} C ${edge.p1.x} ${edge.p1.y}, ${edge.p2.x} ${edge.p2.y}, ${edge.p3.x} ${edge.p3.y}`;

          const t = (phase + idx * 0.19) % 1;
          const bead = cubicBezierAt(edge.p0, edge.p1, edge.p2, edge.p3, t);
          const beadAlpha = isSelected ? 0.95 : hasSelection ? 0.28 : 0.78;

          return (
            <React.Fragment key={`${edge.node.ticker}-${idx}`}>
              <Path
                d={d}
                stroke={edge.color}
                strokeOpacity={lineAlpha}
                strokeWidth={strokeW}
                strokeLinecap="round"
                fill="none"
              />
              <Circle
                cx={bead.x}
                cy={bead.y}
                r={isSelected ? 3.8 : 2.8}
                fill={edge.color}
                fillOpacity={beadAlpha}
              />
            </React.Fragment>
          );
        })}
      </Svg>

      {/* Center Target Company Node */}
      <Pressable
        onPress={onCenterTap}
        style={({ pressed }) => [
          styles.centerNode,
          {
            left: centerPt.x - centerCardW * 0.5,
            top: centerPt.y - centerCardH * 0.5,
            width: centerCardW,
            height: centerCardH,
            backgroundColor: colors.accent,
            borderWidth: selectedTicker === stock.ticker ? 2 : 0,
            borderColor: centerTextColor,
            transform: [{ scale: pressed && onCenterTap ? 0.97 : 1 }],
          },
        ]}
      >
        <View style={styles.centerTopRow}>
          <StockLogo ticker={stock.ticker} size={22} />
          <Text
            style={[styles.centerTicker, { color: centerTextColor }]}
            numberOfLines={1}
          >
            {stock.ticker}
          </Text>
        </View>
        <Text
          style={[styles.centerPrice, { color: centerTextColor }]}
          numberOfLines={1}
        >
          {stock.sector}
        </Text>
        <Text
          style={[
            styles.centerPct,
            { color: centerTextColor, opacity: 0.9 },
          ]}
        >
          {stock.supplyChain.length} links
        </Text>
      </Pressable>

      {/* Upstream Suppliers */}
      {suppliers.map((node, i) => (
        <NodeCard
          key={`sup-${node.ticker}`}
          node={node}
          left={supplierPositions[i].x - sideCardW * 0.5}
          top={supplierPositions[i].y - sideCardH * 0.5}
          width={sideCardW}
          height={sideCardH}
          roleColor={roleColor(node.role, colors)}
          selected={selectedTicker === node.ticker}
          compact={isCompact}
          onPress={onNodeTap ? () => onNodeTap(node) : undefined}
        />
      ))}

      {/* Downstream Customers & Peers */}
      {rightNodes.map((node, i) => (
        <NodeCard
          key={`right-${node.ticker}`}
          node={node}
          left={rightPositions[i].x - sideCardW * 0.5}
          top={rightPositions[i].y - sideCardH * 0.5}
          width={sideCardW}
          height={sideCardH}
          roleColor={roleColor(node.role, colors)}
          selected={selectedTicker === node.ticker}
          compact={isCompact}
          onPress={onNodeTap ? () => onNodeTap(node) : undefined}
        />
      ))}
    </View>
  );

  return (
    <View onLayout={onLayout} style={styles.wrapper}>
      {showZoomControls && (
        <View style={styles.zoomBar}>
          <Pressable
            onPress={() => setZoom((z) => Math.max(0.85, +(z - 0.15).toFixed(2)))}
            style={[
              styles.zoomBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="remove" size={15} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => setZoom(1)}
            style={[
              styles.zoomBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.zoomText, { color: colors.textSecondary }]}>
              {Math.round(zoom * 100)}%
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setZoom((z) => Math.min(1.45, +(z + 0.15).toFixed(2)))}
            style={[
              styles.zoomBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="add" size={15} color={colors.textPrimary} />
          </Pressable>
        </View>
      )}

      {showZoomControls ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ minWidth: containerWidth }}
        >
          {canvasNode}
        </ScrollView>
      ) : (
        canvasNode
      )}
    </View>
  );
}

function NodeCard({
  node,
  left,
  top,
  width,
  height,
  roleColor: dotColor,
  selected,
  compact,
  onPress,
}: {
  node: SupplyChainNode;
  left: number;
  top: number;
  width: number;
  height: number;
  roleColor: string;
  selected: boolean;
  compact: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.nodeCard,
        {
          left,
          top,
          width,
          height,
          paddingHorizontal: compact ? 8 : 10,
          backgroundColor: selected ? colors.surfaceElevated : colors.surface,
          borderColor: selected ? dotColor : colors.border,
          borderWidth: selected ? 1.5 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      <View style={styles.nodeHeader}>
        <StockLogo ticker={node.ticker} size={compact ? 18 : 20} />
        <Text
          style={[
            styles.nodeTicker,
            { color: colors.textPrimary, fontSize: compact ? 10 : 11 },
          ]}
          numberOfLines={1}
        >
          {node.ticker}
        </Text>
        {node.verifiedTicker !== false && (
          <Ionicons name="checkmark-circle" size={11} color={colors.positive} />
        )}
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        {!compact && (
          <Text
            style={[
              styles.nodePct,
              {
                color: dotColor,
                fontSize: 9.5,
              },
            ]}
          >
            {node.role}
          </Text>
        )}
      </View>
      <Text
        style={[
          styles.nodePrice,
          { color: colors.textSecondary, fontSize: compact ? 9.5 : 10.5 },
        ]}
        numberOfLines={1}
      >
        {node.exposure}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  zoomBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 2,
  },
  zoomBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 11,
  },
  zoneLabel: {
    position: 'absolute',
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
  },
  centerNode: {
    position: 'absolute',
    borderRadius: 16,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  centerTicker: {
    fontFamily: FontFamily.numBold,
    fontSize: 13.5,
  },
  centerPrice: {
    fontFamily: FontFamily.numBold,
    fontSize: 12,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  centerPct: {
    fontFamily: FontFamily.numSemiBold,
    fontSize: 10,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  nodeCard: {
    position: 'absolute',
    borderRadius: 12,
    justifyContent: 'center',
  },
  nodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  nodeTicker: {
    fontFamily: FontFamily.numBold,
    flex: 1,
  },
  nodeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  nodePrice: {
    fontFamily: FontFamily.numMedium,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  nodePct: {
    fontFamily: FontFamily.numSemiBold,
    fontVariant: ['tabular-nums'],
  },
});
