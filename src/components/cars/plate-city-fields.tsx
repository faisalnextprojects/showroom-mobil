"use client";

import { useState } from "react";
import { Field, INPUT_CLASS } from "@/components/cars/form-parts";
import { PLATE_GROUPS } from "@/lib/car-details";
import { getCityOptions } from "@/lib/plate-cities";

interface PlateCityFieldsProps {
  initialPlate?: string | null;
  initialCity?: string | null;
}

export default function PlateCityFields({
  initialPlate,
  initialCity,
}: PlateCityFieldsProps) {
  const [plate, setPlate] = useState(initialPlate ?? "");
  const [city, setCity] = useState(initialCity ?? "");

  const cities = getCityOptions(plate);
  const options = city && !cities.includes(city) ? [city, ...cities] : cities;

  const handlePlateChange = (value: string) => {
    setPlate(value);
    if (city && !getCityOptions(value).includes(city)) setCity("");
  };

  return (
    <>
      <Field label="Plat Nomor">
        <select
          name="plate_code"
          value={plate}
          onChange={(e) => handlePlateChange(e.target.value)}
          className={INPUT_CLASS}
        >
          <option value="">Pilih kode plat</option>
          {PLATE_GROUPS.map((group) => (
            <optgroup key={group.island} label={group.island}>
              {group.plates.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} - {item.region}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>

      <Field label="Kota">
        <select
          name="city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className={INPUT_CLASS}
        >
          <option value="">Pilih kota</option>
          {options.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
