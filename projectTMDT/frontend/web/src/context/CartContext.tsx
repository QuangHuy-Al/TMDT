"use client";

import React, { createContext, useContext, useState } from "react";
import type { BillingCycle } from "@/types/d1";
import { PLANS } from "@/lib/mock-data";
import { createSessionState } from "@/lib/session-state";

export interface CartAddonItem {
  skuId: string;
  name: string;
  unitPriceVnd: number;
  quantity: number;
}

export interface CartState {
  planSlug: string;
  planName: string;
  cycle: BillingCycle;
  recurringBoxVnd: number;
  roastLevel: string;
  brewMethod: string;
  addons: CartAddonItem[];
}

interface CartContextValue {
  cart: CartState;
  isLoggedIn: boolean;
  userName: string;
  setCart: React.Dispatch<React.SetStateAction<CartState>>;
  updateAddonQty: (skuId: string, delta: number) => void;
  addAddon: (item: Omit<CartAddonItem, "quantity">) => void;
  removeAddon: (skuId: string) => void;
  loginDemo: (name?: string) => void;
  logoutDemo: () => void;
}

const defaultCart: CartState = {
  planSlug: PLANS[0].slug,
  planName: PLANS[0].name,
  cycle: "BIWEEKLY",
  recurringBoxVnd: PLANS[0].recurringPriceVnd,
  roastLevel: "Vừa",
  brewMethod: "Phin truyền thống",
  addons: [
    {
      skuId: "sku-ac-01",
      name: "Phin nhôm truyền thống",
      unitPriceVnd: 45000,
      quantity: 1,
    },
  ],
};

const CartContext = createContext<CartContextValue | null>(null);
const cartStore = createSessionState("d1_cart_v1", defaultCart);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const cart = cartStore.useValue();
  const setCart = cartStore.set;
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [userName, setUserName] = useState("Nguyễn Văn A");

  const updateAddonQty = (skuId: string, delta: number) => {
    setCart((prev) => ({
      ...prev,
      addons: prev.addons
        .map((a) => (a.skuId === skuId ? { ...a, quantity: a.quantity + delta } : a))
        .filter((a) => a.quantity > 0),
    }));
  };

  const addAddon = (item: Omit<CartAddonItem, "quantity">) => {
    setCart((prev) => {
      const existing = prev.addons.find((a) => a.skuId === item.skuId);
      if (existing) {
        return {
          ...prev,
          addons: prev.addons.map((a) =>
            a.skuId === item.skuId ? { ...a, quantity: a.quantity + 1 } : a
          ),
        };
      }
      return { ...prev, addons: [...prev.addons, { ...item, quantity: 1 }] };
    });
  };

  const removeAddon = (skuId: string) => {
    setCart((prev) => ({
      ...prev,
      addons: prev.addons.filter((a) => a.skuId !== skuId),
    }));
  };

  const loginDemo = (name = "Nguyễn Văn A") => {
    setIsLoggedIn(true);
    setUserName(name);
  };

  const logoutDemo = () => {
    setIsLoggedIn(false);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        isLoggedIn,
        userName,
        setCart,
        updateAddonQty,
        addAddon,
        removeAddon,
        loginDemo,
        logoutDemo,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
