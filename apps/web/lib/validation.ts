import { z } from 'zod';

const optionalNumber = z.union([z.number(), z.string().transform((v) => v === '' ? undefined : Number(v))]).optional();

export const onboardingSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  organizationType: z.enum(['supplier','buyer','processor','logistics','enterprise','mixed']),
  role: z.enum(['supplier','buyer','logistics','enterprise_member','owner']),
  phone: z.string().trim().max(40).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  region: z.string().trim().max(100).optional().default(''),
  country: z.string().trim().max(100).default('Ghana')
});

export const listingSchema = z.object({
  kind: z.enum(['rescue','exchange']),
  title: z.string().trim().min(3).max(140),
  category: z.string().trim().min(2).max(80),
  subcategory: z.string().trim().min(2, 'Add the variety, grade or subcategory.').max(80),
  quantity: z.coerce.number().positive().max(100000000),
  unit: z.string().trim().min(1).max(30),
  conditionGrade: z.enum(['excellent','good','fair','processing_only','unknown']),
  conditionNotes: z.string().trim().min(10, 'Add useful condition or specification notes.').max(1200),
  availableAt: z.string().min(4, 'Select when the resource is available.'),
  harvestedAt: z.string().optional().default(''),
  expiresAt: z.string().optional().default(''),
  askingPrice: z.preprocess(
    value => (
      value == null ||
      (typeof value === 'string' && !value.trim()) ||
      typeof value === 'boolean' ||
      (typeof value !== 'number' && typeof value !== 'string')
    ) ? undefined : value,
    z.coerce.number().finite().nonnegative('Asking price cannot be negative.')
  ),
  negotiable: z.coerce.boolean().default(true),
  currency: z.enum(['GHS','NGN','KES','ZAR','RWF','ZMW']),
  locationLabel: z.string().trim().min(2).max(180),
  city: z.string().trim().min(2).max(100),
  region: z.string().trim().min(2).max(100),
  country: z.enum(['Ghana','Nigeria','Kenya','South Africa','Rwanda','Zambia']),
  latitude: optionalNumber,
  longitude: optionalNumber,
  contaminationStatus: z.enum(['none_known','needs_review','declared']).default('none_known'),
  recurringFrequency: z.enum(['one_time','weekly','monthly','continuous']).default('one_time'),
  saveAsDraft: z.coerce.boolean().default(false)
}).superRefine((d,ctx)=>{
  const available = Date.parse(d.availableAt);
  const harvested = d.harvestedAt ? Date.parse(d.harvestedAt) : null;
  const expires = d.expiresAt ? Date.parse(d.expiresAt) : null;

  if(!Number.isFinite(available)){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['availableAt'],message:'Select a valid availability date.'});
  }

  if(harvested !== null && !Number.isFinite(harvested)){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['harvestedAt'],message:'Select a valid preparation date.'});
  }

  if(expires !== null && !Number.isFinite(expires)){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['expiresAt'],message:'Select a valid expiry date.'});
  }

  if(expires !== null && expires <= available){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['expiresAt'],message:'Expiry must be later than availability.'});
  }

  if(harvested !== null && harvested > available){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['harvestedAt'],message:'Preparation cannot be later than availability.'});
  }

  if((d.latitude == null) !== (d.longitude == null)){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['latitude'],message:'Both GPS coordinates are required together.'});
  }

  if(d.latitude != null && (!Number.isFinite(d.latitude) || Math.abs(d.latitude)>90)){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['latitude'],message:'Invalid latitude.'});
  }

  if(d.longitude != null && (!Number.isFinite(d.longitude) || Math.abs(d.longitude)>180)){
    ctx.addIssue({code:z.ZodIssueCode.custom,path:['longitude'],message:'Invalid longitude.'});
  }

  if(d.kind==='rescue'){
    if(!d.harvestedAt)ctx.addIssue({code:z.ZodIssueCode.custom,path:['harvestedAt'],message:'Select when this resource was harvested or prepared.'});
    if(!d.expiresAt)ctx.addIssue({code:z.ZodIssueCode.custom,path:['expiresAt'],message:'Select the latest useful date/time.'});
  }
});

export const demandSchema = z.object({
  title: z.string().trim().min(3).max(140),
  kind: z.enum(['rescue','exchange','all']).default('all'),
  category: z.string().trim().min(2).max(80),
  minQuantity: z.coerce.number().nonnegative().default(0),
  maxQuantity: z.coerce.number().positive(),
  unit: z.string().trim().min(1).max(30),
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  currency: z.string().length(3).default('GHS'),
  locationLabel: z.string().trim().min(2).max(180),
  latitude: optionalNumber,
  longitude: optionalNumber,
  radiusKm: z.coerce.number().min(1).max(2000).default(150),
  requirements: z.string().trim().max(1200).optional().default('')
});

export const offerSchema = z.object({
  listingId: z.string().uuid(),
  quantity: z.coerce.number().positive(),
  unitPrice: z.preprocess(
    value => (
      value == null ||
      (typeof value === 'string' && !value.trim()) ||
      typeof value === 'boolean' ||
      (typeof value !== 'number' && typeof value !== 'string')
    ) ? undefined : value,
    z.coerce.number().finite().nonnegative()
  ),
  pickupTerms: z.string().trim().max(800).optional().default(''),
  note: z.string().trim().max(1000).optional().default(''),
  expiresInHours: z.coerce.number().min(1).max(168).default(24)
});

export const logisticsQuoteSchema = z.object({
  orderId: z.string().uuid(),
  amount: z.coerce.number().nonnegative(),
  estimatedPickupAt: z.string().min(4),
  etaHours: z.coerce.number().positive().max(240),
  notes: z.string().trim().max(800).optional().default('')
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().default(''),
  preferredLanguage: z.string().trim().max(10).default('en')
});

export const organizationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  email: z.string().email().or(z.literal('')).optional().default(''),
  website: z.string().url().or(z.literal('')).optional().default(''),
  address: z.string().trim().max(220).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  region: z.string().trim().max(100).optional().default(''),
  country: z.string().trim().max(100).default('Ghana')
});

export const shipmentUpdateSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(['pickup_scheduled','picked_up','in_transit','delivered','cancelled']),
  pickupAt: z.string().optional().default(''),
  etaAt: z.string().optional().default(''),
  notes: z.string().trim().max(1000).optional().default('')
});

export const disputeSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().trim().min(3).max(160),
  detail: z.string().trim().max(1800).optional().default('')
});

export const notificationSettingsSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().default(''),
  preferredLanguage: z.string().trim().min(2).max(10).default('en'),
  notificationEmail: z.coerce.boolean().default(true),
  notificationSms: z.coerce.boolean().default(false),
  notificationWhatsapp: z.coerce.boolean().default(false),
  avatarUrl: z.string().url().or(z.literal('')).optional().default('')
});

export const memberInviteSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(['admin','supplier','buyer','logistics','finance','operator','enterprise_member'])
});

export const adminOrganizationSchema = z.object({
  organizationId: z.string().uuid(),
  verificationStatus: z.enum(['pending','verified','rejected','suspended'])
});

export const adminListingSchema = z.object({
  listingId: z.string().uuid(),
  status: z.enum(['active','suspended','cancelled'])
});

export const disputeResolutionSchema = z.object({
  disputeId: z.string().uuid(),
  status: z.enum(['under_review','resolved','rejected']),
  resolution: z.string().trim().max(1800).optional().default('')
});

export const settlementActionSchema = z.object({
  settlementId: z.string().uuid(),
  status: z.enum(['ready','processing','paid','failed','on_hold','refunded']),
  payoutProvider: z.string().trim().max(80).optional().default(''),
  payoutReference: z.string().trim().max(160).optional().default(''),
  note: z.string().trim().max(1200).optional().default('')
});

export const platformTeamAccessSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(['user','operator','finance','admin']),
  permissions: z.array(z.enum(['verification','listings','disputes','support','settlements','team'])).max(6)
});
