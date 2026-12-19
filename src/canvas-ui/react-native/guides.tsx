import React from 'react';
import { Platform, Text, View, type ViewStyle } from 'react-native';
import { nativeGuideBounds } from './guide-geometry';
import type { NativeCanvasFrame, NativeCanvasNode } from './scene';

export function NativeGuides({
    width,
    height,
    grid,
    bounds,
    nodes,
    frame,
    mediaSizes,
}: {
    width: number;
    height: number;
    grid: boolean;
    bounds: boolean;
    nodes: NativeCanvasNode[];
    frame: Pick<NativeCanvasFrame, 'textLayers' | 'images'>;
    mediaSizes: Readonly<Record<string, { width: number; height: number }>>;
}): React.ReactElement | null {
    if ((!grid && !bounds) || width <= 0 || height <= 0) return null;
    const lines: React.ReactNode[] = [];
    if (grid) {
        for (let x = 0; x < width; x += 50) {
            lines.push(
                <View
                    key={`x${x}`}
                    style={{
                        position: 'absolute',
                        left: x,
                        top: 0,
                        width: 1,
                        height,
                        backgroundColor: x === 0 ? '#dc2626' : x % 100 ? '#47556924' : '#4755694d',
                    }}
                />,
            );
            if (x % 100 === 0)
                lines.push(
                    <Text
                        key={`xl${x}`}
                        style={{
                            position: 'absolute',
                            left: x + 3,
                            top: 1,
                            fontSize: 10,
                            color: '#334155',
                        }}
                    >
                        {x}
                    </Text>,
                );
        }
        for (let y = 0; y < height; y += 50) {
            lines.push(
                <View
                    key={`y${y}`}
                    style={{
                        position: 'absolute',
                        left: 0,
                        top: y,
                        width,
                        height: 1,
                        backgroundColor: y === 0 ? '#16a34a' : y % 100 ? '#47556924' : '#4755694d',
                    }}
                />,
            );
            if (y > 0 && y % 100 === 0)
                lines.push(
                    <Text
                        key={`yl${y}`}
                        style={{
                            position: 'absolute',
                            left: 3,
                            top: y + 1,
                            fontSize: 10,
                            color: '#334155',
                        }}
                    >
                        {y}
                    </Text>,
                );
        }
    }
    const boxes = bounds
        ? nativeGuideBounds(nodes, frame, mediaSizes).map((node) => {
              const { x, y } = node;
              const transform: ViewStyle = node.transform
                  ? {
                        transformOrigin: [0, 0, 0],
                        transform: [
                            {
                                matrix:
                                    Platform.OS === 'web'
                                        ? [
                                              ...node.transform.slice(0, 4),
                                              node.transform[0] * x +
                                                  node.transform[2] * y +
                                                  node.transform[4] -
                                                  x,
                                              node.transform[1] * x +
                                                  node.transform[3] * y +
                                                  node.transform[5] -
                                                  y,
                                          ]
                                        : [
                                              node.transform[0],
                                              node.transform[1],
                                              0,
                                              0,
                                              node.transform[2],
                                              node.transform[3],
                                              0,
                                              0,
                                              0,
                                              0,
                                              1,
                                              0,
                                              node.transform[0] * x +
                                                  node.transform[2] * y +
                                                  node.transform[4] -
                                                  x,
                                              node.transform[1] * x +
                                                  node.transform[3] * y +
                                                  node.transform[5] -
                                                  y,
                                              0,
                                              1,
                                          ],
                            },
                        ],
                    }
                  : {};
              const box = (
                  <View
                      key={node.key}
                      style={{
                          position: 'absolute',
                          left: x,
                          top: y,
                          width: node.width,
                          height: node.height,
                          borderWidth: 1,
                          borderColor: '#e11d48',
                          ...transform,
                      }}
                  >
                      <Text style={{ fontSize: 10, color: '#9f1239' }}>
                          {Math.round(node.width * 10) / 10} × {Math.round(node.height * 10) / 10}
                      </Text>
                  </View>
              );
              if (!node.clip) return box;
              return (
                  <View
                      key={node.key}
                      style={{
                          position: 'absolute',
                          left: node.clip.x,
                          top: node.clip.y,
                          width: node.clip.width,
                          height: node.clip.height,
                          overflow: 'hidden',
                      }}
                  >
                      <View
                          style={{
                              position: 'absolute',
                              left: -node.clip.x,
                              top: -node.clip.y,
                              width,
                              height,
                          }}
                      >
                          {box}
                      </View>
                  </View>
              );
          })
        : [];
    return (
        <View
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}
        >
            {lines}
            {boxes}
        </View>
    );
}
