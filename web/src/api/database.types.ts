// Supabase에서 뽑은 DB 타입이에요. 직접 고치지 말고, 표를 바꾸면 다시 뽑아요.
// (Supabase MCP generate_typescript_types, 프로젝트 xbfopwldzmaullpbfhav)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  public: {
    Tables: {
      books: {
        Row: {
          author: string | null
          book_id: number
          cover_path: string | null
          created_at: string
          isbn: string | null
          memo: string | null
          price: number
          published_on: string | null
          title: string
          sort_order: number | null
          user_id: number
        }
        Insert: {
          author?: string | null
          book_id?: never
          cover_path?: string | null
          created_at?: string
          isbn?: string | null
          memo?: string | null
          price?: number
          published_on?: string | null
          title: string
          sort_order?: number | null
          user_id?: number
        }
        Update: {
          author?: string | null
          book_id?: never
          cover_path?: string | null
          created_at?: string
          isbn?: string | null
          memo?: string | null
          price?: number
          published_on?: string | null
          title?: string
          sort_order?: number | null
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: 'books_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['user_id']
          },
        ]
      }
      deliveries: {
        Row: {
          book_id: number | null
          created_at: string
          deal_type: string
          delivered_on: string
          delivery_id: number
          delivery_type: string
          goods_id: number | null
          memo: string | null
          paid_on: string | null
          quantity: number
          sample_quantity: number
          shop_id: number
          supply_rate: number | null
          tax_invoice: boolean
        }
        Insert: {
          book_id?: number | null
          created_at?: string
          deal_type: string
          delivered_on: string
          delivery_id?: never
          delivery_type?: string
          goods_id?: number | null
          memo?: string | null
          paid_on?: string | null
          quantity: number
          sample_quantity?: number
          shop_id: number
          supply_rate?: number | null
          tax_invoice?: boolean
        }
        Update: {
          book_id?: number | null
          created_at?: string
          deal_type?: string
          delivered_on?: string
          delivery_id?: never
          delivery_type?: string
          goods_id?: number | null
          memo?: string | null
          paid_on?: string | null
          quantity?: number
          sample_quantity?: number
          shop_id?: number
          supply_rate?: number | null
          tax_invoice?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'deliveries_book_id_fkey'
            columns: ['book_id']
            isOneToOne: false
            referencedRelation: 'books'
            referencedColumns: ['book_id']
          },
          {
            foreignKeyName: 'deliveries_goods_id_fkey'
            columns: ['goods_id']
            isOneToOne: false
            referencedRelation: 'goods'
            referencedColumns: ['goods_id']
          },
          {
            foreignKeyName: 'deliveries_shop_id_fkey'
            columns: ['shop_id']
            isOneToOne: false
            referencedRelation: 'shops'
            referencedColumns: ['shop_id']
          },
        ]
      }
      fair_books: {
        Row: {
          book_id: number
          brought_quantity: number
          fair_book_id: number
          fair_id: number
          gift_quantity: number
          sample_quantity: number
          sold_quantity: number
          unit_price: number
        }
        Insert: {
          book_id: number
          brought_quantity?: number
          fair_book_id?: never
          fair_id: number
          gift_quantity?: number
          sample_quantity?: number
          sold_quantity?: number
          unit_price: number
        }
        Update: {
          book_id?: number
          brought_quantity?: number
          fair_book_id?: never
          fair_id?: number
          gift_quantity?: number
          sample_quantity?: number
          sold_quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: 'fair_books_book_id_fkey'
            columns: ['book_id']
            isOneToOne: false
            referencedRelation: 'books'
            referencedColumns: ['book_id']
          },
          {
            foreignKeyName: 'fair_books_fair_id_fkey'
            columns: ['fair_id']
            isOneToOne: false
            referencedRelation: 'fairs'
            referencedColumns: ['fair_id']
          },
        ]
      }
      fair_gift_rules: {
        Row: {
          fair_book_id: number | null
          fair_gift_rule_id: number
          fair_goods_id: number | null
          fair_id: number
          gift_fair_book_id: number | null
          gift_fair_goods_id: number | null
          quantity: number
        }
        ComputedFields: never
        Insert: {
          fair_book_id?: number | null
          fair_gift_rule_id?: never
          fair_goods_id?: number | null
          fair_id: number
          gift_fair_book_id?: number | null
          gift_fair_goods_id?: number | null
          quantity?: number
        }
        Update: {
          fair_book_id?: number | null
          fair_gift_rule_id?: never
          fair_goods_id?: number | null
          fair_id?: number
          gift_fair_book_id?: number | null
          gift_fair_goods_id?: number | null
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "fair_gift_rules_book_fkey"
            columns: ["fair_id", "fair_book_id"]
            isOneToOne: false
            referencedRelation: "fair_books"
            referencedColumns: ["fair_id", "fair_book_id"]
          },
          {
            foreignKeyName: "fair_gift_rules_fair_id_fkey"
            columns: ["fair_id"]
            isOneToOne: false
            referencedRelation: "fairs"
            referencedColumns: ["fair_id"]
          },
          {
            foreignKeyName: "fair_gift_rules_gift_book_fkey"
            columns: ["fair_id", "gift_fair_book_id"]
            isOneToOne: false
            referencedRelation: "fair_books"
            referencedColumns: ["fair_id", "fair_book_id"]
          },
          {
            foreignKeyName: "fair_gift_rules_gift_goods_fkey"
            columns: ["fair_id", "gift_fair_goods_id"]
            isOneToOne: false
            referencedRelation: "fair_goods"
            referencedColumns: ["fair_id", "fair_goods_id"]
          },
          {
            foreignKeyName: "fair_gift_rules_goods_fkey"
            columns: ["fair_id", "fair_goods_id"]
            isOneToOne: false
            referencedRelation: "fair_goods"
            referencedColumns: ["fair_id", "fair_goods_id"]
          },
        ]
      }
      fair_goods: {
        Row: {
          brought_quantity: number
          fair_goods_id: number
          fair_id: number
          gift_quantity: number
          goods_id: number
          sample_quantity: number
          sold_quantity: number
          unit_price: number
        }
        Insert: {
          brought_quantity?: number
          fair_goods_id?: never
          fair_id: number
          gift_quantity?: number
          goods_id: number
          sample_quantity?: number
          sold_quantity?: number
          unit_price: number
        }
        Update: {
          brought_quantity?: number
          fair_goods_id?: never
          fair_id?: number
          gift_quantity?: number
          goods_id?: number
          sample_quantity?: number
          sold_quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: 'fair_goods_fair_id_fkey'
            columns: ['fair_id']
            isOneToOne: false
            referencedRelation: 'fairs'
            referencedColumns: ['fair_id']
          },
          {
            foreignKeyName: 'fair_goods_goods_id_fkey'
            columns: ['goods_id']
            isOneToOne: false
            referencedRelation: 'goods'
            referencedColumns: ['goods_id']
          },
        ]
      }
      fair_sale_items: {
        Row: {
          fair_book_id: number | null
          fair_goods_id: number | null
          fair_sale_id: number
          fair_sale_item_id: number
          is_gift: boolean
          quantity: number
          unit_price: number
        }
        Insert: {
          fair_book_id?: number | null
          fair_goods_id?: number | null
          fair_sale_id: number
          fair_sale_item_id?: never
          is_gift?: boolean
          quantity: number
          unit_price: number
        }
        Update: {
          fair_book_id?: number | null
          fair_goods_id?: number | null
          fair_sale_id?: number
          fair_sale_item_id?: never
          is_gift?: boolean
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: 'fair_sale_items_fair_book_id_fkey'
            columns: ['fair_book_id']
            isOneToOne: false
            referencedRelation: 'fair_books'
            referencedColumns: ['fair_book_id']
          },
          {
            foreignKeyName: 'fair_sale_items_fair_goods_id_fkey'
            columns: ['fair_goods_id']
            isOneToOne: false
            referencedRelation: 'fair_goods'
            referencedColumns: ['fair_goods_id']
          },
          {
            foreignKeyName: 'fair_sale_items_fair_sale_id_fkey'
            columns: ['fair_sale_id']
            isOneToOne: false
            referencedRelation: 'fair_sales'
            referencedColumns: ['fair_sale_id']
          },
        ]
      }
      fair_sales: {
        Row: {
          fair_id: number
          fair_sale_id: number
          payment_method: string | null
          sold_at: string
          user_id: number | null
        }
        Insert: {
          fair_id: number
          fair_sale_id?: never
          payment_method?: string | null
          sold_at?: string
          user_id?: number | null
        }
        Update: {
          fair_id?: number
          fair_sale_id?: never
          payment_method?: string | null
          sold_at?: string
          user_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'fair_sales_fair_id_fkey'
            columns: ['fair_id']
            isOneToOne: false
            referencedRelation: 'fairs'
            referencedColumns: ['fair_id']
          },
          {
            foreignKeyName: 'fair_sales_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['user_id']
          },
        ]
      }
      fairs: {
        Row: {
          cost_amount: number
          created_at: string
          end_on: string | null
          fair_id: number
          memo: string | null
          name: string
          payment_methods: string[]
          place: string | null
          start_on: string
          studio_id: number | null
          user_id: number | null
        }
        Insert: {
          cost_amount?: number
          created_at?: string
          end_on?: string | null
          fair_id?: never
          memo?: string | null
          name: string
          payment_methods?: string[]
          place?: string | null
          start_on: string
          studio_id?: number | null
          user_id?: number | null
        }
        Update: {
          cost_amount?: number
          created_at?: string
          end_on?: string | null
          fair_id?: never
          memo?: string | null
          name?: string
          payment_methods?: string[]
          place?: string | null
          start_on?: string
          studio_id?: number | null
          user_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'fairs_studio_id_fkey'
            columns: ['studio_id']
            isOneToOne: false
            referencedRelation: 'studios'
            referencedColumns: ['studio_id']
          },
          {
            foreignKeyName: 'fairs_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['user_id']
          },
        ]
      }
      goods: {
        Row: {
          category: string | null
          cost: number | null
          created_at: string
          goods_id: number
          memo: string | null
          name: string
          photo_path: string | null
          price: number
          quantity: number
          sort_order: number | null
          user_id: number
        }
        Insert: {
          category?: string | null
          cost?: number | null
          created_at?: string
          goods_id?: never
          memo?: string | null
          name: string
          photo_path?: string | null
          price?: number
          quantity?: number
          sort_order?: number | null
          user_id?: number
        }
        Update: {
          category?: string | null
          cost?: number | null
          created_at?: string
          goods_id?: never
          memo?: string | null
          name?: string
          photo_path?: string | null
          price?: number
          quantity?: number
          sort_order?: number | null
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: 'goods_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['user_id']
          },
        ]
      }
      printings: {
        Row: {
          book_id: number
          cost: number | null
          edition: number
          memo: string | null
          printed_on: string | null
          printing_id: number
          printing_no: number
          quantity: number
          trim_height: number | null
          trim_size: string | null
          trim_width: number | null
        }
        Insert: {
          book_id: number
          cost?: number | null
          edition?: number
          memo?: string | null
          printed_on?: string | null
          printing_id?: never
          printing_no?: number
          quantity: number
          trim_height?: number | null
          trim_size?: string | null
          trim_width?: number | null
        }
        Update: {
          book_id?: number
          cost?: number | null
          edition?: number
          memo?: string | null
          printed_on?: string | null
          printing_id?: never
          printing_no?: number
          quantity?: number
          trim_height?: number | null
          trim_size?: string | null
          trim_width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'printings_book_id_fkey'
            columns: ['book_id']
            isOneToOne: false
            referencedRelation: 'books'
            referencedColumns: ['book_id']
          },
        ]
      }
      settlements: {
        Row: {
          amount: number
          book_id: number | null
          created_at: string
          deal_type: string
          goods_id: number | null
          memo: string | null
          paid_on: string | null
          period_end: string
          period_start: string
          settlement_id: number
          shop_id: number
          sold_quantity: number
        }
        Insert: {
          amount: number
          book_id?: number | null
          created_at?: string
          deal_type?: string
          goods_id?: number | null
          memo?: string | null
          paid_on?: string | null
          period_end: string
          period_start: string
          settlement_id?: never
          shop_id: number
          sold_quantity: number
        }
        Update: {
          amount?: number
          book_id?: number | null
          created_at?: string
          deal_type?: string
          goods_id?: number | null
          memo?: string | null
          paid_on?: string | null
          period_end?: string
          period_start?: string
          settlement_id?: never
          shop_id?: number
          sold_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: 'settlements_book_id_fkey'
            columns: ['book_id']
            isOneToOne: false
            referencedRelation: 'books'
            referencedColumns: ['book_id']
          },
          {
            foreignKeyName: 'settlements_goods_id_fkey'
            columns: ['goods_id']
            isOneToOne: false
            referencedRelation: 'goods'
            referencedColumns: ['goods_id']
          },
          {
            foreignKeyName: 'settlements_shop_id_fkey'
            columns: ['shop_id']
            isOneToOne: false
            referencedRelation: 'shops'
            referencedColumns: ['shop_id']
          },
        ]
      }
      shops: {
        Row: {
          created_at: string
          deal_type: string
          memo: string | null
          name: string
          phone: string | null
          shop_id: number
          supply_rate: number | null
          tax_invoice: boolean
          sort_order: number | null
          user_id: number
        }
        Insert: {
          created_at?: string
          deal_type?: string
          memo?: string | null
          name: string
          phone?: string | null
          shop_id?: never
          supply_rate?: number | null
          tax_invoice?: boolean
          sort_order?: number | null
          user_id?: number
        }
        Update: {
          created_at?: string
          deal_type?: string
          memo?: string | null
          name?: string
          phone?: string | null
          shop_id?: never
          supply_rate?: number | null
          tax_invoice?: boolean
          sort_order?: number | null
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: 'shops_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['user_id']
          },
        ]
      }
      stock_outs: {
        Row: {
          book_id: number | null
          channel: string | null
          created_at: string
          goods_id: number | null
          memo: string | null
          out_on: string
          out_type: string
          quantity: number
          recipient: string | null
          stock_out_id: number
          unit_price: number
        }
        Insert: {
          book_id?: number | null
          channel?: string | null
          created_at?: string
          goods_id?: number | null
          memo?: string | null
          out_on: string
          out_type?: string
          quantity: number
          recipient?: string | null
          stock_out_id?: never
          unit_price?: number
        }
        Update: {
          book_id?: number | null
          channel?: string | null
          created_at?: string
          goods_id?: number | null
          memo?: string | null
          out_on?: string
          out_type?: string
          quantity?: number
          recipient?: string | null
          stock_out_id?: never
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: 'stock_outs_book_id_fkey'
            columns: ['book_id']
            isOneToOne: false
            referencedRelation: 'books'
            referencedColumns: ['book_id']
          },
          {
            foreignKeyName: 'stock_outs_goods_id_fkey'
            columns: ['goods_id']
            isOneToOne: false
            referencedRelation: 'goods'
            referencedColumns: ['goods_id']
          },
        ]
      }
      studio_invites: {
        Row: {
          created_at: string
          email: string
          invited_by: number
          studio_id: number
          studio_invite_id: number
        }
        Insert: {
          created_at?: string
          email: string
          invited_by?: number
          studio_id: number
          studio_invite_id?: never
        }
        Update: {
          created_at?: string
          email?: string
          invited_by?: number
          studio_id?: number
          studio_invite_id?: never
        }
        Relationships: [
          {
            foreignKeyName: 'studio_invites_invited_by_fkey'
            columns: ['invited_by']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['user_id']
          },
          {
            foreignKeyName: 'studio_invites_studio_id_fkey'
            columns: ['studio_id']
            isOneToOne: false
            referencedRelation: 'studios'
            referencedColumns: ['studio_id']
          },
        ]
      }
      studio_members: {
        Row: {
          joined_at: string
          role: string
          studio_id: number
          studio_member_id: number
          user_id: number
        }
        Insert: {
          joined_at?: string
          role?: string
          studio_id: number
          studio_member_id?: never
          user_id: number
        }
        Update: {
          joined_at?: string
          role?: string
          studio_id?: number
          studio_member_id?: never
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: 'studio_members_studio_id_fkey'
            columns: ['studio_id']
            isOneToOne: false
            referencedRelation: 'studios'
            referencedColumns: ['studio_id']
          },
          {
            foreignKeyName: 'studio_members_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['user_id']
          },
        ]
      }
      studios: {
        Row: {
          created_at: string
          memo: string | null
          name: string
          studio_id: number
        }
        Insert: {
          created_at?: string
          memo?: string | null
          name: string
          studio_id?: never
        }
        Update: {
          created_at?: string
          memo?: string | null
          name?: string
          studio_id?: never
        }
        Relationships: []
      }
      users: {
        Row: {
          auth_id: string
          bg_color: string | null
          created_at: string
          nickname: string
          publisher_name: string | null
          user_id: number
        }
        Insert: {
          auth_id: string
          bg_color?: string | null
          created_at?: string
          nickname: string
          publisher_name?: string | null
          user_id?: never
        }
        Update: {
          auth_id?: string
          bg_color?: string | null
          created_at?: string
          nickname?: string
          publisher_name?: string | null
          user_id?: never
        }
        Relationships: []
      }
    }
    Views: {
      v_book_stock: {
        Row: {
          book_id: number | null
          fair_gift: number | null
          fair_sample: number | null
          fair_sold: number | null
          printed: number | null
          shop_in: number | null
          shop_return: number | null
          shop_sample: number | null
          stock: number | null
          stock_out: number | null
          title: string | null
        }
        Relationships: []
      }
      v_goods_stock: {
        Row: {
          fair_gift: number | null
          fair_sample: number | null
          fair_sold: number | null
          goods_id: number | null
          made: number | null
          name: string | null
          shop_in: number | null
          shop_return: number | null
          shop_sample: number | null
          stock: number | null
          stock_out: number | null
        }
        Relationships: []
      }
      v_shop_stock: {
        Row: {
          book_id: number | null
          cash_in: number | null
          cash_settled: number | null
          consign_in: number | null
          goods_id: number | null
          item_name: string | null
          remaining: number | null
          returned: number | null
          settled: number | null
          shop_id: number | null
          shop_name: string | null
        }
        Relationships: []
      }
      v_unpaid: {
        Row: {
          amount: number | null
          base_on: string | null
          book_id: number | null
          goods_id: number | null
          item_name: string | null
          kind: string | null
          shop_id: number | null
          shop_name: string | null
          source_id: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_studio_invite: { Args: { p_invite_id: number }; Returns: number }
      app_user_id: { Args: Record<PropertyKey, never>; Returns: number }
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined }
      can_manage_fair: { Args: { p_fair_id: number }; Returns: boolean }
      can_see_fair: { Args: { p_fair_id: number }; Returns: boolean }
      cancel_fair_sale: { Args: { p_fair_sale_id: number }; Returns: undefined }
      create_studio: { Args: { p_memo?: string; p_name: string }; Returns: number }
      fair_accepts_owner: { Args: { p_fair_id: number; p_owner_id: number }; Returns: boolean }
      fair_sell: { Args: { p_delta: number; p_item_id: number; p_kind: string }; Returns: number }
      is_studio_owner: { Args: { p_studio_id: number }; Returns: boolean }
      my_confirmed_email: { Args: Record<PropertyKey, never>; Returns: string }
      my_studio_ids: { Args: Record<PropertyKey, never>; Returns: number[] }
      my_studio_invites: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          invite_id: number
          invited_by_nickname: string
          member_count: number
          studio_id: number
          studio_name: string
        }[]
      }
      my_studio_mate_ids: { Args: Record<PropertyKey, never>; Returns: number[] }
      owns_book: { Args: { p_book_id: number }; Returns: boolean }
      owns_goods: { Args: { p_goods_id: number }; Returns: boolean }
      owns_shop: { Args: { p_shop_id: number }; Returns: boolean }
      register_fair_sale: { Args: { p_fair_id: number; p_items: Json; p_payment_method?: string }; Returns: number }
      reorder_items: { Args: { p_ids: number[]; p_kind: string }; Returns: undefined }
      save_my_fair_gifts: {
        Args: { p_fair_id: number; p_owner_user_id?: number; p_rules: Json }
        Returns: undefined
      }
      transfer_studio_owner: { Args: { p_studio_id: number; p_user_id: number }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
