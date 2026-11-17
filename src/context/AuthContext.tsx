"use client"

import React, { createContext, useCallback, useContext, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { User } from "@/types"
import { authService } from "@/services/auth.service"
import type { LoginCredentials } from "@/services/auth.service"
import { authStorage } from "@/lib/auth-storage"
import { SessionTimeout, type SessionEndReason } from "@/components/auth/SessionTimeout"

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credentials: LoginCredentials, redirectTo?: string) => Promise<void>
  verifyRegistrationOtp: (userAccountId: string, code: string) => Promise<void>
  refreshUser: () => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    authStorage.clearLegacyStorage()
    // Without a session there's no one to load, so loading settles straight away
    const restore = authStorage.getAccessToken()
      ? authService
          .getMe()
          .then(({ user: currentUser }) => setUser(currentUser))
          .catch(() => {
            authStorage.clearTokens()
            setUser(null)
          })
      : Promise.resolve()
    restore.finally(() => setIsLoading(false))
  }, [])

  const login = async (credentials: LoginCredentials, redirectTo = "/portal/dashboard") => {
    setIsLoading(true)
    try {
      const authenticatedUser = await authService.login(credentials)
      setUser(authenticatedUser)
      router.replace(redirectTo)
    } finally {
      setIsLoading(false)
    }
  }

  const verifyRegistrationOtp = async (userAccountId: string, code: string) => {
    setIsLoading(true)
    try {
      const authenticatedUser = await authService.verifyRegistrationOtp(userAccountId, code)
      setUser(authenticatedUser)
    } finally {
      setIsLoading(false)
    }
  }

  const refreshUser = async () => {
    const { user: currentUser } = await authService.getMe()
    setUser(currentUser)
    return currentUser
  }

  const endSession = useCallback(async (reason: SessionEndReason) => {
    // Another tab already signed out, so there is no server session left to end
    if (reason === "elsewhere") authStorage.clearTokens()
    else await authService.logout()
    setUser(null)
    router.replace(reason === "timeout" ? "/auth/login?reason=timeout" : "/auth/login")
  }, [router])

  const logout = () => {
    void endSession("user")
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        verifyRegistrationOtp,
        refreshUser,
        logout,
      }}
    >
      {children}
      {user && <SessionTimeout onSessionEnd={endSession} />}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
