export function stepGlassHover(
    spring: { value: number; velocity: number; target: number },
    dt: number,
): boolean {
    const acceleration = (spring.target - spring.value) * 280 - spring.velocity * 20;
    spring.velocity += acceleration * dt;
    spring.value += spring.velocity * dt;
    if (Math.abs(spring.target - spring.value) < 0.001 && Math.abs(spring.velocity) < 0.01) {
        spring.value = spring.target;
        spring.velocity = 0;
        return true;
    }
    return false;
}
