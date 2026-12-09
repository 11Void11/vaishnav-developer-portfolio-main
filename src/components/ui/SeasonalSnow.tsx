
import { useEffect, useState } from "react";
import Snowfall from "react-snowfall";

export default function SeasonalSnow() {
    const [images, setImages] = useState<HTMLImageElement[]>([]);

    useEffect(() => {
        const crystal = new Image();

        crystal.onload = () => {
            setImages([crystal]);
        };

        crystal.src = "/snowflake.svg";
    }, []);

    return (
        <Snowfall
            snowflakeCount={70}
            images={images}
            radius={[8, 16]}
            speed={[0.5, 2]}
            wind={[-0.5, 1]}
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "100vw",
                height: "100vh",
                pointerEvents: "none",
                zIndex: 9999,
                opacity: 0.75,
            }}
        />
    );
}
