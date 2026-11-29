import { PrismaClient, UserRole, VerificationStatus, CertType, WeldProcess, WeldPosition, IndustryType, EquipmentType, DocumentType, ServiceCategory, PriceUnit, RequestUrgency } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clean existing data (development only)
  if (process.env.NODE_ENV === 'development') {
    await prisma.review.deleteMany();
    await prisma.timelineEvent.deleteMany();
    await prisma.message.deleteMany();
    await prisma.quote.deleteMany();
    await prisma.serviceRequest.deleteMany();
    await prisma.service.deleteMany();
    await prisma.professionalDocument.deleteMany();
    await prisma.professionalEquipment.deleteMany();
    await prisma.professionalIndustry.deleteMany();
    await prisma.professionalPosition.deleteMany();
    await prisma.professionalMaterial.deleteMany();
    await prisma.professionalProcess.deleteMany();
    await prisma.professionalCertification.deleteMany();
    await prisma.professionalProfile.deleteMany();
    await prisma.clientProfile.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.notificationPrefs.deleteMany();
    await prisma.pushToken.deleteMany();
    await prisma.verification.deleteMany();
    await prisma.session.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();
    console.log('🧹 Cleaned existing data');
  }

  // Password hash for test users
  const passwordHash = await hash('Test@123', 12);

  // ===== CREATE TEST USERS =====
  console.log('👥 Creating test users...');

  // Admin user
  const admin = await prisma.user.create({
    data: {
      email: 'admin@metalhub.com.br',
      phone: '+5511999990000',
      name: 'Admin MetalHub',
      role: 'ADMIN',
      emailVerified: new Date(),
      phoneVerified: new Date(),
      wallet: { create: { balance: 10000 } },
      notificationPrefs: { create: {} },
    },
  });

  // Client users (companies)
  const clientUsers = await Promise.all([
    prisma.user.create({
      data: {
        email: 'compras@petrobras.com.br',
        phone: '+5521988887777',
        name: 'João Silva - Petrobras',
        role: 'CLIENT',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        clientProfile: {
          create: {
            companyName: 'Petrobras',
            cnpj: '33.000.167/0001-01',
            industry: 'Oil & Gas',
            companySize: '200+',
            address: {
              cep: '20031-170',
              logradouro: 'Av. República do Chile',
              numero: '65',
              bairro: 'Centro',
              cidade: 'Rio de Janeiro',
              uf: 'RJ',
              lat: -22.9068,
              lng: -43.1729,
            },
            purchasingVolume: 'Enterprise',
          },
        },
        wallet: { create: { balance: 5000 } },
        notificationPrefs: { create: {} },
      },
    }),
    prisma.user.create({
      data: {
        email: 'engenharia@modec.com.br',
        phone: '+5522999998888',
        name: 'Maria Santos - MODEC',
        role: 'CLIENT',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        clientProfile: {
          create: {
            companyName: 'MODEC',
            cnpj: '04.252.205/0001-62',
            industry: 'Oil & Gas Offshore',
            companySize: '200+',
            address: {
              cep: '28905-000',
              logradouro: 'Rod. Amaral Peixoto',
              numero: 's/n',
              bairro: 'Imboassica',
              cidade: 'Macaé',
              uf: 'RJ',
              lat: -22.3708,
              lng: -41.7869,
            },
            purchasingVolume: 'Alto',
          },
        },
        wallet: { create: { balance: 3000 } },
        notificationPrefs: { create: {} },
      },
    }),
    prisma.user.create({
      data: {
        email: 'manutencao@vallourec.com.br',
        phone: '+5531988887777',
        name: 'Carlos Oliveira - Vallourec',
        role: 'CLIENT',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        clientProfile: {
          create: {
            companyName: 'Vallourec',
            cnpj: '17.579.198/0001-17',
            industry: 'Tubos de Aço',
            companySize: '200+',
            address: {
              cep: '30130-170',
              logradouro: 'Av. do Contorno',
              numero: '4747',
              bairro: 'Funcionários',
              cidade: 'Belo Horizonte',
              uf: 'MG',
              lat: -19.935,
              lng: -43.938,
            },
            purchasingVolume: 'Médio',
          },
        },
        wallet: { create: { balance: 2000 } },
        notificationPrefs: { create: {} },
      },
    }),
  ]);

  // Professional users (welders, inspectors, engineers)
  const proUsers = await Promise.all([
    // Soldador TIG Offshore experiente
    prisma.user.create({
      data: {
        email: 'roberto.tig@email.com',
        phone: '+5521977776666',
        name: 'Roberto Alves - Soldador TIG 6G',
        role: 'PROFESSIONAL',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        professionalProfile: {
          create: {
            cpf: '123.456.789-00',
            rg: '12.345.678-9',
            headline: 'Soldador TIG Inox 6G - Offshore 12 anos - Certificado AWS/ASME/Petrobras',
            bio: 'Especialista em soldagem TIG de aços inoxidáveis (304/304L, 316/316L, 2205, 2507) e ligas de níquel (625, 825, C276). Experiência em plataformas FPSO, dutos submarinos e vasos de pressão ASME Seção VIII. Certificado AWS CWI, ASME IX, Petrobras N-1988, NR10, NR33, NR35. Disponível para embarque imediato (helicóptero/navio). Equipamentos próprios: Miller Dynasty 400, Lincoln Precision TIG 375.',
            profileVideoUrl: 'https://cdn.metalhub.com.br/videos/roberto-tig-intro.mp4',
            portfolioImages: [
              'https://cdn.metalhub.com.br/portfolio/roberto-1.jpg',
              'https://cdn.metalhub.com.br/portfolio/roberto-2.jpg',
              'https://cdn.metalhub.com.br/portfolio/roberto-3.jpg',
            ],
            address: {
              cep: '24020-100',
              logradouro: 'Rua Dr. Paulo Alves',
              numero: '250',
              bairro: 'Icaraí',
              cidade: 'Niterói',
              uf: 'RJ',
              lat: -22.883,
              lng: -43.103,
            },
            travelRadius: 500,
            availableForTravel: true,
            offshoreAvailable: true,
            internationalAvailable: true,
            verificationStatus: 'APPROVED',
            verifiedAt: new Date('2024-01-15'),
            isAvailable: true,
            certifications: {
              create: [
                { type: 'AWS_CWI', certNumber: '1234567', issuedBy: 'AWS', issuedAt: new Date('2020-03-15'), expiresAt: new Date('2026-03-15'), scope: 'TIG/GTAW All Positions', verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'ASME_IX', certNumber: 'ASME-IX-789', issuedBy: 'ASME', issuedAt: new Date('2019-06-20'), scope: 'Section IX Welding Qualifications', verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'PETROBRAS_QUAL', certNumber: 'PBR-QUAL-456', issuedBy: 'Petrobras', issuedAt: new Date('2021-09-10'), expiresAt: new Date('2025-09-10'), scope: 'N-1988 Offshore Welding', verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'NR10', certNumber: 'NR10-789', issuedBy: 'SENAI', issuedAt: new Date('2023-01-15'), expiresAt: new Date('2025-01-15'), verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'NR33', certNumber: 'NR33-789', issuedBy: 'SENAI', issuedAt: new Date('2023-01-15'), expiresAt: new Date('2025-01-15'), verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'NR35', certNumber: 'NR35-789', issuedBy: 'SENAI', issuedAt: new Date('2023-01-15'), expiresAt: new Date('2025-01-15'), verified: true, verifiedAt: new Date('2024-01-15') },
              ],
            },
            processes: {
              create: [
                { process: 'GTAW', level: 4, yearsExp: 12, materials: ['304/304L', '316/316L', '2205', '2507', '625', '825', 'C276', 'Titanium Gr2'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'], thicknesses: ['1-3mm', '3-10mm', '10-25mm'], certified: true, wpsNumbers: ['WPS-TIG-001', 'WPS-TIG-002', 'WPS-TIG-003'] },
                { process: 'SMAW', level: 3, yearsExp: 8, materials: ['E308L', 'E309L', 'E316L', 'E2209', 'ENiCrMo-3'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G'], thicknesses: ['3-10mm', '10-25mm'], certified: true },
                { process: 'GMAW', level: 3, yearsExp: 6, materials: ['ER308L', 'ER316L', 'ER2209', 'ERNiCrMo-3'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G'], thicknesses: ['1-3mm', '3-10mm'], certified: false },
              ],
            },
            materials: {
              create: [
                { materialGroup: 'Stainless Steel', grades: ['304/304L', '316/316L', '321', '347', '904L'], thicknessRange: '1-50mm', certified: true },
                { materialGroup: 'Duplex/Super Duplex', grades: ['2205', '2507', 'Zeron 100'], thicknessRange: '3-40mm', certified: true },
                { materialGroup: 'Nickel Alloys', grades: ['625', '825', 'C276', '600', '400'], thicknessRange: '2-30mm', certified: true },
                { materialGroup: 'Titanium', grades: ['Gr2', 'Gr5', 'Gr7'], thicknessRange: '1-15mm', certified: true },
              ],
            },
            positions: {
              create: [
                { position: 'INCLINED_6G', certified: true, processes: ['GTAW', 'SMAW'] },
                { position: 'INCLINED_5G', certified: true, processes: ['GTAW', 'SMAW'] },
                { position: 'OVERHEAD_4G', certified: true, processes: ['GTAW', 'SMAW'] },
              ],
            },
            industries: {
              create: [
                { industry: 'OIL_GAS_OFFSHORE', yearsExp: 10, projects: ['FPSO Cidade de Ilhabela', 'FPSO Guanabara', 'Duto Rota 3', 'Plataforma P-75'] },
                { industry: 'PRESSURE_VESSELS', yearsExp: 8, projects: ['Vasos separadores FPSO', 'Trocadores de calor', 'Reatores petroquímicos'] },
                { industry: 'PIPING_PIGGING', yearsExp: 7, projects: ['Dutos submarinos 24"', 'Spools offshore', 'Pigging launchers/receivers'] },
              ],
            },
            equipment: {
              create: [
                { equipment: 'INVERTER_TIG_AC_DC', brand: 'Miller', model: 'Dynasty 400', specs: { amperage: '5-400A', dutyCycle: '60% @ 400A', voltage: '220/380V 3ph', features: ['AC Balance', 'Pulse', 'Sequencer'] }, owned: true },
                { equipment: 'INVERTER_TIG_DC', brand: 'Lincoln Electric', model: 'Precision TIG 375', specs: { amperage: '2-375A', dutyCycle: '60% @ 375A', voltage: '220/380V 3ph' }, owned: true },
                { equipment: 'OVEN_ELECTRODE', brand: 'Phoenix', model: 'PE-50', specs: { capacity: '50kg', temperature: '50-300°C' }, owned: true },
                { equipment: 'FERITOSCOPE', brand: 'Magritek', model: 'Feritscope FMP30', specs: { range: '0.5-100 FN' }, owned: true },
              ],
            },
            documents: {
              create: [
                { type: 'CERTIFICADO_SOLDADOR', fileUrl: 'https://cdn.metalhub.com.br/docs/roberto-cert-tig.pdf', fileName: 'Certificado_TIG_6G.pdf', mimeType: 'application/pdf', size: 2048576, verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'ASME_IX_PQR', fileUrl: 'https://cdn.metalhub.com.br/docs/roberto-pqr-tig.pdf', fileName: 'PQR_TIG_Inox.pdf', mimeType: 'application/pdf', size: 1048576, verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'PETROBRAS_HABILITACAO', fileUrl: 'https://cdn.metalhub.com.br/docs/roberto-petrobras.pdf', fileName: 'Habilitacao_Petrobras.pdf', mimeType: 'application/pdf', size: 524288, verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'EXAME_MEDICO_ASO', fileUrl: 'https://cdn.metalhub.com.br/docs/roberto-aso.pdf', fileName: 'ASO_2024.pdf', mimeType: 'application/pdf', size: 307200, expiresAt: new Date('2025-01-15'), verified: true, verifiedAt: new Date('2024-01-15') },
                { type: 'VIDEO_APRESENTACAO', fileUrl: 'https://cdn.metalhub.com.br/videos/roberto-tig-intro.mp4', fileName: 'Intro_Roberto.mp4', mimeType: 'video/mp4', size: 15728640, verified: true, verifiedAt: new Date('2024-01-15') },
              ],
            },
          },
        },
        wallet: { create: { balance: 500 } },
        notificationPrefs: { create: { whatsappEnabled: true } },
      },
    }),

    // Caldeireiro / Tubista Offshore
    prisma.user.create({
      data: {
        email: 'marcos.caldeireiro@email.com',
        phone: '+5522988887777',
        name: 'Marcos Pereira - Caldeireiro/Tubista',
        role: 'PROFESSIONAL',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        professionalProfile: {
          create: {
            cpf: '234.567.890-11',
            rg: '23.456.789-0',
            headline: 'Caldeireiro/Tubista Offshore - Spools 2-24" - NR13/ASME/Petrobras',
            bio: 'Caldeireiro e tubista com 15 anos em offshore. Especialista em fabricação e montagem de spools (2" a 24"), vasos de pressão ASME Seção VIII Div 1, trocadores de calor, skids de injeção. Leitura de isométricos, P&ID, folhas de dados. Certificado NR13 (caldeiras/vasos pressão), ASME IX, Petrobras, NR10, NR33, NR35. Equipe própria de 4 profissionais. Equipamentos: roscadeira 2-12", curvadora de tubos, máquinas de flangeamento, serra fita.',
            address: {
              cep: '27930-000',
              logradouro: 'Av. Atlântica',
              numero: '1200',
              bairro: 'Centro',
              cidade: 'Macaé',
              uf: 'RJ',
              lat: -22.3708,
              lng: -41.7869,
            },
            travelRadius: 300,
            availableForTravel: true,
            offshoreAvailable: true,
            verificationStatus: 'APPROVED',
            verifiedAt: new Date('2024-02-01'),
            isAvailable: true,
            certifications: {
              create: [
                { type: 'ASME_IX', certNumber: 'ASME-IX-456', issuedBy: 'ASME', issuedAt: new Date('2018-03-10'), scope: 'Section VIII Div 1 Fabrication', verified: true, verifiedAt: new Date('2024-02-01') },
                { type: 'PETROBRAS_QUAL', certNumber: 'PBR-QUAL-789', issuedBy: 'Petrobras', issuedAt: new Date('2020-05-15'), expiresAt: new Date('2025-05-15'), scope: 'Offshore Piping & Vessels', verified: true, verifiedAt: new Date('2024-02-01') },
                { type: 'NR13', certNumber: 'NR13-456', issuedBy: 'SENAI', issuedAt: new Date('2022-06-20'), expiresAt: new Date('2026-06-20'), verified: true, verifiedAt: new Date('2024-02-01') },
                { type: 'NR10', certNumber: 'NR10-456', issuedBy: 'SENAI', issuedAt: new Date('2023-02-10'), expiresAt: new Date('2025-02-10'), verified: true, verifiedAt: new Date('2024-02-01') },
                { type: 'NR33', certNumber: 'NR33-456', issuedBy: 'SENAI', issuedAt: new Date('2023-02-10'), expiresAt: new Date('2025-02-10'), verified: true, verifiedAt: new Date('2024-02-01') },
                { type: 'NR35', certNumber: 'NR35-456', issuedBy: 'SENAI', issuedAt: new Date('2023-02-10'), expiresAt: new Date('2025-02-10'), verified: true, verifiedAt: new Date('2024-02-01') },
              ],
            },
            processes: {
              create: [
                { process: 'SMAW', level: 4, yearsExp: 15, materials: ['E6010', 'E7018', 'E308L', 'E309L'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'], thicknesses: ['3-10mm', '10-25mm', '25mm+'], certified: true, wpsNumbers: ['WPS-SMAW-001', 'WPS-SMAW-002'] },
                { process: 'GTAW', level: 3, yearsExp: 8, materials: ['ER70S-2', 'ER308L', 'ER309L'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'INCLINED_5G'], thicknesses: ['1-3mm', '3-10mm'], certified: true },
                { process: 'GMAW', level: 3, yearsExp: 10, materials: ['ER70S-6', 'ER308L'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G'], thicknesses: ['3-10mm', '10-25mm'], certified: false },
                { process: 'FCAW', level: 3, yearsExp: 5, materials: ['E71T-1', 'E308LT-1'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G'], thicknesses: ['3-10mm', '10-25mm'], certified: false },
              ],
            },
            materials: {
              create: [
                { materialGroup: 'Carbon Steel', grades: ['A106 Gr.B', 'A53 Gr.B', 'A105', 'A234 WPB', 'A516 Gr.70'], thicknessRange: '3-100mm', certified: true },
                { materialGroup: 'Stainless Steel', grades: ['304/304L', '316/316L', '304H', '316H'], thicknessRange: '2-50mm', certified: true },
                { materialGroup: 'Alloy Steel', grades: ['A335 P11', 'A335 P22', 'A335 P91'], thicknessRange: '5-60mm', certified: false },
              ],
            },
            industries: {
              create: [
                { industry: 'OIL_GAS_OFFSHORE', yearsExp: 12, projects: ['FPSO Anita Garibaldi', 'FPSO Frade', 'P-67', 'P-69', 'Dutos Rota 1 e 2'] },
                { industry: 'PRESSURE_VESSELS', yearsExp: 10, projects: ['Separadores bifásicos', 'Vasos de flash', 'Scrubbers', 'Acumuladores'] },
                { industry: 'PIPING_PIGGING', yearsExp: 15, projects: ['Spools 2-24"', 'Launchers/Receivers 12-24"', 'Piping topside FPSO'] },
              ],
            },
            equipment: {
              create: [
                { equipment: 'INVERTER_MULTIPROCESS', brand: 'Lincoln Electric', model: 'Power Wave S350', specs: { amperage: '5-350A', dutyCycle: '60% @ 350A', processes: ['SMAW', 'GMAW', 'FCAW', 'GTAW'] }, owned: true },
                { equipment: 'INVERTER_MIG_MAG', brand: 'Miller', model: 'Deltaweld 500', specs: { amperage: '15-500A', dutyCycle: '100% @ 400A' }, owned: true },
                { equipment: 'SAW_TRACTOR', brand: 'ESAB', model: 'A6S Arc Master', specs: { amperage: '300-1200A', travelSpeed: '0.2-2.0 m/min' }, owned: false },
              ],
            },
          },
        },
        wallet: { create: { balance: 300 } },
        notificationPrefs: { create: { whatsappEnabled: true } },
      },
    }),

    // Inspetor CWI / Nível 2 UT/PT/MT
    prisma.user.create({
      data: {
        email: 'andre.cwi@email.com',
        phone: '+5511966665555',
        name: 'André Costa - Inspetor CWI N2',
        role: 'PROFESSIONAL',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        professionalProfile: {
          create: {
            cpf: '345.678.901-22',
            rg: '34.567.890-1',
            headline: 'Inspetor CWI / Nível 2 UT-PT-MT-VT - ASME/AWS/ISO/API - Offshore/Onshore',
            bio: 'Inspetor de soldagem certificado AWS CWI (Certified Welding Inspector) com 10 anos de experiência. Qualificações Nível 2: UT (Ultrassom - Phased Array/TOFD), PT (Líquido Penetrante), MT (Partículas Magnéticas), VT (Visual). Experiência em inspeção de vasos de pressão ASME VIII, dutos API 5L/1104, estruturas AWS D1.1, offshore API RP 2A. Auditoria de procedimentos WPS/PQR, qualificação de soldadores, recebimento de material, inspeção dimensional. Relatórios em português/inglês. Disponível para embarque offshore e viagens nacionais.',
            address: {
              cep: '04542-000',
              logradouro: 'Rua Funchal',
              numero: '418',
              bairro: 'Vila Olímpia',
              cidade: 'São Paulo',
              uf: 'SP',
              lat: -23.598,
              lng: -46.678,
            },
            travelRadius: 1000,
            availableForTravel: true,
            offshoreAvailable: true,
            verificationStatus: 'APPROVED',
            verifiedAt: new Date('2024-01-20'),
            isAvailable: true,
            certifications: {
              create: [
                { type: 'AWS_CWI', certNumber: 'CWI-123456', issuedBy: 'AWS', issuedAt: new Date('2016-08-15'), expiresAt: new Date('2025-08-15'), scope: 'All Codes', verified: true, verifiedAt: new Date('2024-01-20') },
                { type: 'ISO_9606', certNumber: 'ISO9606-789', issuedBy: 'DNV', issuedAt: new Date('2018-03-20'), expiresAt: new Date('2024-03-20'), scope: 'Welder Qualification Examiner', verified: true, verifiedAt: new Date('2024-01-20') },
                { type: 'ABS_CERT', certNumber: 'ABS-SI-456', issuedBy: 'ABS', issuedAt: new Date('2019-11-10'), expiresAt: new Date('2024-11-10'), scope: 'Surveyor Welding', verified: true, verifiedAt: new Date('2024-01-20') },
                { type: 'NR10', certNumber: 'NR10-123', issuedBy: 'SENAI', issuedAt: new Date('2023-03-15'), expiresAt: new Date('2025-03-15'), verified: true, verifiedAt: new Date('2024-01-20') },
                { type: 'NR33', certNumber: 'NR33-123', issuedBy: 'SENAI', issuedAt: new Date('2023-03-15'), expiresAt: new Date('2025-03-15'), verified: true, verifiedAt: new Date('2024-01-20') },
                { type: 'NR35', certNumber: 'NR35-123', issuedBy: 'SENAI', issuedAt: new Date('2023-03-15'), expiresAt: new Date('2025-03-15'), verified: true, verifiedAt: new Date('2024-01-20') },
              ],
            },
            processes: {
              create: [
                { process: 'GTAW', level: 3, yearsExp: 5, materials: ['304/304L', '316/316L', 'Carbon Steel'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'], thicknesses: ['1-3mm', '3-10mm', '10-25mm'], certified: false },
                { process: 'SMAW', level: 3, yearsExp: 5, materials: ['E6010', 'E7018', 'E308L', 'E309L'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'], thicknesses: ['3-10mm', '10-25mm'], certified: false },
              ],
            },
            industries: {
              create: [
                { industry: 'OIL_GAS_OFFSHORE', yearsExp: 8, projects: ['FPSO Almirante Barroso', 'FPSO Sepetiba', 'Plataformas P-71 a P-76', 'Dutos Pré-Sal'] },
                { industry: 'PRESSURE_VESSELS', yearsExp: 10, projects: ['Vasos ASME VIII Div 1/2', 'Trocadores TEMA', 'Reatores', 'Esferas de armazenamento'] },
                { industry: 'PIPING_PIGGING', yearsExp: 8, projects: ['Dutos 4-48" API 5L', 'Hot tapping', 'Line stopping', 'Pigging'] },
                { industry: 'STRUCTURAL_STEEL', yearsExp: 6, projects: ['Jackets offshore', 'Topside modules', 'Pontes', 'Galpões industriais'] },
              ],
            },
            equipment: {
              create: [
                { equipment: 'UT_PHASED_ARRAY', brand: 'Olympus', model: 'OmniScan MX2', specs: { channels: '64', probes: '16-128 elementos', software: 'OmniPC' }, owned: true },
                { equipment: 'TOFD', brand: 'Olympus', model: 'OmniScan MX2', specs: { channels: '4', probes: 'TOFD pares 5/10MHz' }, owned: true },
                { equipment: 'FERITOSCOPE', brand: 'Magritek', model: 'Feritscope FMP30', specs: { range: '0.5-100 FN' }, owned: true },
                { equipment: 'HARDNESS_TESTER', brand: 'Phase II', model: 'PHT-1800', specs: { scales: 'Rockwell B/C, Brinell, Vickers' }, owned: true },
              ],
            },
          },
        },
        wallet: { create: { balance: 400 } },
        notificationPrefs: { create: { whatsappEnabled: true } },
      },
    }),

    // Engenheiro de Soldagem / WPS/PQR
    prisma.user.create({
      data: {
        email: 'paula.wps@email.com',
        phone: '+5531977776666',
        name: 'Paula Mendes - Eng. Soldagem WPS/PQR',
        role: 'PROFESSIONAL',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        professionalProfile: {
          create: {
            cpf: '456.789.012-33',
            rg: '45.678.901-2',
            headline: 'Engenheira de Soldagem - Desenvolvimento WPS/PQR - ASME IX/ISO 15614 - Qualificação',
            bio: 'Engenheira Mecânica com especialização em Engenharia de Soldagem (PUC-RJ). 8 anos desenvolvendo e qualificando WPS/PQR conforme ASME Seção IX, ISO 15614, AWS D1.1, API 1104. Experiência em aços carbono, ligas, inoxidáveis, duplex, super duplex, ligas de níquel, titânio. Suporte a auditorias Petrobras, Shell, Equinor, ABS, DNV. Treinamento de inspetores e soldadores. Documentação bilíngue (PT/EN). Trabalho remoto ou presencial.',
            address: {
              cep: '30130-170',
              logradouro: 'Av. do Contorno',
              numero: '4747',
              bairro: 'Funcionários',
              cidade: 'Belo Horizonte',
              uf: 'MG',
              lat: -19.935,
              lng: -43.938,
            },
            travelRadius: 500,
            availableForTravel: true,
            remoteAllowed: true,
            verificationStatus: 'APPROVED',
            verifiedAt: new Date('2024-01-10'),
            isAvailable: true,
            certifications: {
              create: [
                { type: 'AWS_CWEng', certNumber: 'CWEng-789', issuedBy: 'AWS', issuedAt: new Date('2020-05-20'), expiresAt: new Date('2026-05-20'), verified: true, verifiedAt: new Date('2024-01-10') },
                { type: 'ASME_IX', certNumber: 'ASME-IX-ENG-456', issuedBy: 'ASME', issuedAt: new Date('2019-08-15'), scope: 'Section IX WPS/PQR Development', verified: true, verifiedAt: new Date('2024-01-10') },
                { type: 'ISO_9606', certNumber: 'ISO-15614-789', issuedBy: 'ISO', issuedAt: new Date('2021-02-10'), scope: 'ISO 15614 Qualification', verified: true, verifiedAt: new Date('2024-01-10') },
              ],
            },
            processes: {
              create: [
                { process: 'GTAW', level: 3, yearsExp: 6, materials: ['304/304L', '316/316L', '2205', '2507', '625', 'C276', 'Titanium'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'], thicknesses: ['1-3mm', '3-10mm', '10-25mm'], certified: false },
                { process: 'SMAW', level: 3, yearsExp: 5, materials: ['E6010', 'E7018', 'E308L', 'E309L', 'E2209', 'ENiCrMo-3'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'], thicknesses: ['3-10mm', '10-25mm'], certified: false },
                { process: 'GMAW', level: 3, yearsExp: 5, materials: ['ER70S-6', 'ER308L', 'ER316L', 'ER2209', 'ERNiCrMo-3'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G'], thicknesses: ['1-3mm', '3-10mm'], certified: false },
                { process: 'FCAW', level: 2, yearsExp: 3, materials: ['E71T-1', 'E308LT-1', 'E316LT-1'], positions: ['FLAT_1G', 'HORIZONTAL_2G'], thicknesses: ['3-10mm'], certified: false },
                { process: 'SAW', level: 2, yearsExp: 2, materials: ['EM12K/F7A2', 'EF308L'], positions: ['FLAT_1G'], thicknesses: ['10-25mm', '25mm+'], certified: false },
              ],
            },
            industries: {
              create: [
                { industry: 'OIL_GAS_ONSHORE', yearsExp: 8, projects: ['Refinarias REPLAN/REDUC/RNEST', 'Dutos TRANSPETRO', 'UTGs'] },
                { industry: 'PRESSURE_VESSELS', yearsExp: 8, projects: ['Vasos ASME VIII Div 1/2', 'Trocadores TEMA R/C/B', 'Reatores', 'Esferas'] },
                { industry: 'PIPING_PIGGING', yearsExp: 6, projects: ['Dutos API 5L Gr.B/X52/X65/X70', 'Hot tapping', 'Pigging'] },
                { industry: 'CHEMICAL_PETROCHEM', yearsExp: 5, projects: ['Plantas petroquímicas', 'Unidades de hidrocraqueamento', 'Alquilação'] },
              ],
            },
            equipment: {
              create: [
                { equipment: 'INVERTER_TIG_AC_DC', brand: 'Lincoln Electric', model: 'Precision TIG 375', specs: { amperage: '2-375A', dutyCycle: '60% @ 375A' }, owned: true },
              ],
            },
          },
        },
        wallet: { create: { balance: 200 } },
        notificationPrefs: { create: { whatsappEnabled: false } },
      },
    }),

    // Soldador Submerso (SAW) - Estruturas grandes
    prisma.user.create({
      data: {
        email: 'ricardo.saw@email.com',
        phone: '+5541988887777',
        name: 'Ricardo Santos - Soldador SAW/Coluna e Lança',
        role: 'PROFESSIONAL',
        emailVerified: new Date(),
        phoneVerified: new Date(),
        professionalProfile: {
          create: {
            cpf: '567.890.123-44',
            rg: '56.789.012-3',
            headline: 'Operador SAW Coluna e Lança - Tanques API 650/620 - Estruturas Navais/Offshore',
            bio: 'Operador especializado em Soldagem a Arco Submerso (SAW) com equipamentos de coluna e lança e tratores. 12 anos em fabricação de tanques de armazenamento API 650/620, cascos de navios, estruturas de jackets offshore, tubulações de grande diâmetro. Experiência com arames sólidos e tubulares, fluxos aglomerados e fundidos. Qualificações ASME IX, AWS D1.1, API 650. NR10, NR13, NR33, NR35. Equipe de 3 operadores. Equipamentos próprios: ESAB A6S, Lincoln LT7, rolo de apoio, posicionadores.',
            address: {
              cep: '83005-000',
              logradouro: 'Rua das Indústrias',
              numero: '500',
              bairro: 'Distrito Industrial',
              cidade: 'São José dos Pinhais',
              uf: 'PR',
              lat: -25.535,
              lng: -49.201,
            },
            travelRadius: 800,
            availableForTravel: true,
            offshoreAvailable: false,
            verificationStatus: 'APPROVED',
            verifiedAt: new Date('2024-02-15'),
            isAvailable: true,
            certifications: {
              create: [
                { type: 'ASME_IX', certNumber: 'ASME-IX-SAW-123', issuedBy: 'ASME', issuedAt: new Date('2017-04-20'), scope: 'SAW Carbon Steel All Positions', verified: true, verifiedAt: new Date('2024-02-15') },
                { type: 'ISO_9606', certNumber: 'ISO9606-SAW-456', issuedBy: 'DNV', issuedAt: new Date('2019-09-10'), expiresAt: new Date('2025-09-10'), scope: 'SAW Operator Qualification', verified: true, verifiedAt: new Date('2024-02-15') },
                { type: 'NR10', certNumber: 'NR10-789', issuedBy: 'SENAI', issuedAt: new Date('2023-04-15'), expiresAt: new Date('2025-04-15'), verified: true, verifiedAt: new Date('2024-02-15') },
                { type: 'NR13', certNumber: 'NR13-789', issuedBy: 'SENAI', issuedAt: new Date('2023-04-15'), expiresAt: new Date('2027-04-15'), verified: true, verifiedAt: new Date('2024-02-15') },
                { type: 'NR33', certNumber: 'NR33-789', issuedBy: 'SENAI', issuedAt: new Date('2023-04-15'), expiresAt: new Date('2025-04-15'), verified: true, verifiedAt: new Date('2024-02-15') },
                { type: 'NR35', certNumber: 'NR35-789', issuedBy: 'SENAI', issuedAt: new Date('2023-04-15'), expiresAt: new Date('2025-04-15'), verified: true, verifiedAt: new Date('2024-02-15') },
              ],
            },
            processes: {
              create: [
                { process: 'SAW', level: 4, yearsExp: 12, materials: ['EM12K/F7A2', 'EM12K/F7P2', 'EF308L', 'EF316L'], positions: ['FLAT_1G'], thicknesses: ['10-25mm', '25mm+'], certified: true, wpsNumbers: ['WPS-SAW-001', 'WPS-SAW-002', 'WPS-SAW-003'] },
                { process: 'SMAW', level: 3, yearsExp: 8, materials: ['E7018', 'E7018-1', 'E308L', 'E309L'], positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G'], thicknesses: ['3-10mm', '10-25mm'], certified: false },
              ],
            },
            materials: {
              create: [
                { materialGroup: 'Carbon Steel', grades: ['A36', 'A516 Gr.70', 'A572 Gr.50', 'A53 Gr.B', 'API 5L X52/X60/X65'], thicknessRange: '6-100mm', certified: true },
                { materialGroup: 'Stainless Steel', grades: ['304/304L', '316/316L'], thicknessRange: '6-50mm', certified: true },
              ],
            },
            industries: {
              create: [
                { industry: 'NAVAL_SHIPBUILDING', yearsExp: 10, projects: ['Cascos navios Suezmax/VLCC', 'Balsas', 'Empurradores', 'Rebocadores'] },
                { industry: 'STRUCTURAL_STEEL', yearsExp: 8, projects: ['Tanques API 650 100.000m3', 'Esferas armazenamento', 'Jacket offshore modules'] },
                { industry: 'TANK_FABRICATION', yearsExp: 12, projects: ['Tanques petróleo bruto', 'Tanques combustíveis', 'Tanques químicos', 'Esferas Horton'] },
              ],
            },
            equipment: {
              create: [
                { equipment: 'SAW_COLUMN_BOOM', brand: 'ESAB', model: 'A6S Arc Master', specs: { amperage: '300-1200A', boomReach: '4m', columnHeight: '3m', travelSpeed: '0.2-2.0 m/min' }, owned: true },
                { equipment: 'SAW_TRACTOR', brand: 'Lincoln Electric', model: 'LT7', specs: { amperage: '300-1000A', travelSpeed: '0.2-1.8 m/min', wireDiameter: '2.4-4.8mm' }, owned: true },
                { equipment: 'POSITIONER_ROTATOR', brand: 'Koike', model: 'PR-50', specs: { capacity: '50 ton', speed: '0.05-0.5 rpm', tilt: '0-135°' }, owned: true },
              ],
            },
          },
        },
        wallet: { create: { balance: 150 } },
        notificationPrefs: { create: { whatsappEnabled: true } },
      },
    }),
  ]);

  console.log(`✅ Created ${1 + clientUsers.length + proUsers.length} users`);

  // ===== CREATE SERVICES FOR PROFESSIONALS =====
  console.log('🔧 Creating professional services...');

  const proProfiles = await prisma.professionalProfile.findMany({
    where: { userId: { in: proUsers.map(u => u.id) } },
  });

  for (const profile of proProfiles) {
    const user = proUsers.find(u => u.id === profile.userId);
    if (!user) continue;

    // Create services based on profile specialties
    if (user.email === 'roberto.tig@email.com') {
      await prisma.service.createMany({
        data: [
          {
            professionalId: profile.id,
            category: 'TIG_WELDING',
            title: 'Soldagem TIG Inox/Duplex/Super Duplex 6G - Offshore',
            description: 'Soldagem TIG de alta qualidade para aços inoxidáveis (304/316/321/347/904L), duplex (2205), super duplex (2507/Zeron 100) e ligas de níquel (625/825/C276). Qualificado 6G todas posições. Certificado AWS CWI, ASME IX, Petrobras. Inspeção 100% VT/PT/UT. Documentação completa WPS/PQR/ITR.',
            processes: ['GTAW'],
            materials: ['304/304L', '316/316L', '2205', '2507', '625', '825', 'C276'],
            positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'],
            thicknessMin: 1,
            thicknessMax: 25,
            diameterMin: 12.7,
            diameterMax: 610,
            basePrice: 1800.00,
            priceUnit: 'DAY',
            minJobValue: 5000.00,
            serviceRadius: 500,
            remoteAllowed: false,
            requiredCerts: ['AWS_CWI', 'ASME_IX', 'PETROBRAS_QUAL'],
            requiredDocs: ['CERTIFICADO_SOLDADOR', 'ASME_IX_PQR', 'EXAME_MEDICO_ASO'],
          },
          {
            professionalId: profile.id,
            category: 'PIPE_FABRICATION',
            title: 'Fabricação Spools Inox/Duplex 2-24" - Offshore',
            description: 'Fabricação e montagem de spools em aço inoxidável e duplex para sistemas de injeção, produção, utilidades. Corte orbital, chanfro, montagem, soldagem TIG raiz + enchimento, inspeção dimensional, VT/PT/UT 100%, embalagem para embarque offshore. Conforme ASME B31.3, Petrobras N-1988.',
            processes: ['GTAW', 'SMAW'],
            materials: ['304/304L', '316/316L', '2205', '2507'],
            positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'INCLINED_5G', 'INCLINED_6G'],
            thicknessMin: 2,
            thicknessMax: 20,
            diameterMin: 25.4,
            diameterMax: 610,
            basePrice: 2200.00,
            priceUnit: 'SPOOL',
            minJobValue: 10000.00,
            serviceRadius: 500,
            remoteAllowed: false,
            requiredCerts: ['AWS_CWI', 'ASME_IX', 'PETROBRAS_QUAL'],
            requiredDocs: ['CERTIFICADO_SOLDADOR', 'ASME_IX_PQR', 'EXAME_MEDICO_ASO'],
          },
        ],
      });
    }

    if (user.email === 'marcos.caldeireiro@email.com') {
      await prisma.service.createMany({
        data: [
          {
            professionalId: profile.id,
            category: 'PIPE_FABRICATION',
            title: 'Fabricação/Montagem Spools Carbono/Inox 2-24" - Onshore/Offshore',
            description: 'Fabricação completa de spools: corte serra fita/orbital, chanfro, montagem em gabaritos, soldagem raiz TIG + enchimento MMA/FCAW, alívio de tensão, inspeção dimensional, VT/PT/MT/UT, jateamento, pintura. Conforme ASME B31.3, ASME VIII, Petrobras, API 5L. Equipe 4 profissionais.',
            processes: ['SMAW', 'GTAW', 'GMAW', 'FCAW'],
            materials: ['A106 Gr.B', 'A53 Gr.B', 'A105', 'A234 WPB', '304/304L', '316/316L'],
            positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G'],
            thicknessMin: 3,
            thicknessMax: 50,
            diameterMin: 50,
            diameterMax: 610,
            basePrice: 1500.00,
            priceUnit: 'SPOOL',
            minJobValue: 8000.00,
            serviceRadius: 300,
            remoteAllowed: false,
            requiredCerts: ['ASME_IX', 'PETROBRAS_QUAL', 'NR13'],
            requiredDocs: ['CERTIFICADO_SOLDADOR', 'ASME_IX_PQR', 'NR13_CERT', 'EXAME_MEDICO_ASO'],
          },
          {
            professionalId: profile.id,
            category: 'PRESSURE_VESSEL_FAB',
            title: 'Fabricação Vasos Pressão ASME VIII Div 1 - Separadores/Scrubbers/Flash',
            description: 'Fabricação de vasos de pressão: corpo, cabeçotes, bocais, suportes, internos. Soldagem SAW (coluna/lança) + MMA/FCAW. Ensaios: hidrostático, VT/PT/MT/UT 100%, dimensional. Documentação: WPS/PQR/PQR, ITP, certificado material (3.1/3.2), relatório NR13. Certificado ASME U-Stamp (via parceiro).',
            processes: ['SAW', 'SMAW', 'FCAW', 'GTAW'],
            materials: ['A516 Gr.70', 'A516 Gr.60', 'A240 304/304L', 'A240 316/316L'],
            positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G'],
            thicknessMin: 6,
            thicknessMax: 100,
            basePrice: 3500.00,
            priceUnit: 'DAY',
            minJobValue: 50000.00,
            serviceRadius: 300,
            remoteAllowed: false,
            requiredCerts: ['ASME_IX', 'NR13', 'PETROBRAS_QUAL'],
            requiredDocs: ['CERTIFICADO_SOLDADOR', 'ASME_IX_PQR', 'NR13_CERT', 'QUALIFICACAO_EMPRESA'],
          },
        ],
      });
    }

    if (user.email === 'andre.cwi@email.com') {
      await prisma.service.createMany({
        data: [
          {
            professionalId: profile.id,
            category: 'CWI_INSPECTION',
            title: 'Inspeção CWI Visual/Dimensional - AWS D1.1 / ASME VIII / API 1104',
            description: 'Inspeção visual (VT) e dimensional de soldas conforme AWS D1.1, ASME Seção VIII, API 1104, API 5L, Petrobras N-1988. Qualificação de soldadores, procedimentos WPS/PQR, recebimento material, montagem, soldagem, pós-soldagem. Relatórios fotográficos, checklists, rastreabilidade. PT/EN.',
            processes: [],
            materials: [],
            positions: [],
            basePrice: 2000.00,
            priceUnit: 'DAY',
            minJobValue: 4000.00,
            serviceRadius: 1000,
            remoteAllowed: true,
            requiredCerts: ['AWS_CWI'],
            requiredDocs: ['CERTIFICADO_CURSO', 'ART_CREA'],
          },
          {
            professionalId: profile.id,
            category: 'UT_INSPECTION',
            title: 'Ultrassom Phased Array / TOFD - Nível 2 Certificado',
            description: 'Inspeção ultrassom avançada: Phased Array (setorial, linear, matrix) e TOFD para detecção/medição de descontinuidades em soldas. Espessuras 3-200mm. Aços carbono, inoxidáveis, duplex, ligas níquel. Conforme ASME V Art. 4/5, ISO 13588, ISO 10863. Relatório com imagens C-scan, B-scan, D-scan. Equipamento Olympus OmniScan MX2.',
            processes: [],
            materials: [],
            positions: [],
            basePrice: 3000.00,
            priceUnit: 'DAY',
            minJobValue: 6000.00,
            serviceRadius: 1000,
            remoteAllowed: false,
            requiredCerts: ['AWS_CWI'],
            requiredDocs: ['CERTIFICADO_CURSO', 'ART_CREA'],
          },
          {
            professionalId: profile.id,
            category: 'PT_MT_INSPECTION',
            title: 'Líquido Penetrante (PT) / Partículas Magnéticas (MT) - Nível 2',
            description: 'Inspeção superficial por PT (colorido/fluorescente) e MT (yoke/prod). Detecção de trincas, porosidade, falta de fusão, undercut. Conforme ASME V Art. 6/7, ASTM E165/E709, ISO 3452/9934. Relatórios com fotos UV/luz branca. Equipamentos próprios calibrados.',
            processes: [],
            materials: [],
            positions: [],
            basePrice: 1500.00,
            priceUnit: 'DAY',
            minJobValue: 3000.00,
            serviceRadius: 1000,
            remoteAllowed: false,
            requiredCerts: ['AWS_CWI'],
            requiredDocs: ['CERTIFICADO_CURSO', 'ART_CREA'],
          },
        ],
      });
    }

    if (user.email === 'paula.wps@email.com') {
      await prisma.service.createMany({
        data: [
          {
            professionalId: profile.id,
            category: 'WPS_PQR_DEVELOPMENT',
            title: 'Desenvolvimento/Qualificação WPS/PQR - ASME IX / ISO 15614 / AWS D1.1',
            description: 'Desenvolvimento completo de WPS (Procedure Specification) e execução/acompanhamento de PQR (Procedure Qualification Record). Inclui: definição de variáveis essenciais/ não essenciais/ suplementares, seleção de consumíveis, parâmetros de soldagem, plano de ensaios (tração, dobra, impacto, macro, dureza), relatório PQR, WPS final. Aços carbono, ligas, inoxidáveis, duplex, super duplex, Ni, Ti. Auditoria Petrobras/Shell/Equinor/ABS/DNV.',
            processes: ['GTAW', 'SMAW', 'GMAW', 'FCAW', 'SAW'],
            materials: ['Carbon Steel', 'Alloy Steel', 'Stainless Steel', 'Duplex/Super Duplex', 'Nickel Alloys', 'Titanium'],
            positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'],
            basePrice: 5000.00,
            priceUnit: 'PROJECT',
            minJobValue: 8000.00,
            serviceRadius: 500,
            remoteAllowed: true,
            requiredCerts: ['AWS_CWEng', 'ASME_IX'],
            requiredDocs: ['CERTIFICADO_CURSO', 'ART_CREA'],
          },
          {
            professionalId: profile.id,
            category: 'WELDING_ENGINEERING',
            title: 'Engenharia de Soldagem - Especificação Técnica / Auditoria / Análise Falha',
            description: 'Serviços de engenharia: especificação técnica de compra (ETC) de consumíveis/equipamentos, auditoria de procedimentos/fabricantes, análise de falha de solda (RCA), seleção de materiais, engenharia de corrosão, desenvolvimento de procedimentos especiais (DSS, CRA, clad, overlay), treinamento NR13/ASME/API. Relatórios técnicos PT/EN.',
            processes: [],
            materials: [],
            positions: [],
            basePrice: 4000.00,
            priceUnit: 'DAY',
            minJobValue: 8000.00,
            serviceRadius: 500,
            remoteAllowed: true,
            requiredCerts: ['AWS_CWEng'],
            requiredDocs: ['CERTIFICADO_CURSO', 'ART_CREA'],
          },
        ],
      });
    }

    if (user.email === 'ricardo.saw@email.com') {
      await prisma.service.createMany({
        data: [
          {
            professionalId: profile.id,
            category: 'SAW_WELDING',
            title: 'Soldagem SAW Coluna e Lança / Trator - Tanques API 650 / Cascos Navais / Jackets',
            description: 'Soldagem a arco submerso (SAW) com equipamentos de coluna e lança (até 4m alcance) e tratores. Tanques de armazenamento API 650/620 (até 100.000m³), cascos de navios (Suezmax/VLCC), módulos de jackets offshore, tubulações grande diâmetro. Arames EM12K/EF308L, fluxos aglomerados/fundidos. Qualificação ASME IX, AWS D1.1, API 650. NR10/13/33/35. Equipe 3 operadores. Produção: 50-150 kg/h.',
            processes: ['SAW'],
            materials: ['A36', 'A516 Gr.70', 'A572 Gr.50', 'API 5L X52/X60/X65', '304/304L', '316/316L'],
            positions: ['FLAT_1G'],
            thicknessMin: 6,
            thicknessMax: 100,
            basePrice: 4000.00,
            priceUnit: 'DAY',
            minJobValue: 20000.00,
            serviceRadius: 800,
            remoteAllowed: false,
            requiredCerts: ['ASME_IX', 'NR13'],
            requiredDocs: ['CERTIFICADO_SOLDADOR', 'ASME_IX_PQR', 'NR13_CERT', 'EXAME_MEDICO_ASO'],
          },
          {
            professionalId: profile.id,
            category: 'TANK_FABRICATION',
            title: 'Fabricação Tanques API 650/620 - Montagem Campo / Oficina',
            description: 'Fabricação completa de tanques: fundo (chapa/annular), corpo (cursos), teto (cônico/geodésico/flutuante), acessórios (bocais, escadas, plataformas, vedação). Soldagem SAW (corpo/teto) + MMA/FCAW (detalhes). Jateamento SA 2.5, pintura sistema 3 camadas. Ensaios: vácuo (fundo), hidrostático, VT/PT/MT/UT. Documentação API 650 Anexo M. Entrega turnkey.',
            processes: ['SAW', 'SMAW', 'FCAW'],
            materials: ['A36', 'A516 Gr.70', 'A572 Gr.50', 'API 2H Gr.50'],
            positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G'],
            thicknessMin: 6,
            thicknessMax: 80,
            basePrice: 150000.00,
            priceUnit: 'PROJECT',
            minJobValue: 300000.00,
            serviceRadius: 800,
            remoteAllowed: false,
            requiredCerts: ['ASME_IX', 'NR13'],
            requiredDocs: ['CERTIFICADO_SOLDADOR', 'ASME_IX_PQR', 'NR13_CERT', 'QUALIFICACAO_EMPRESA'],
          },
        ],
      });
    }
  }

  console.log('✅ Created professional services');

  // ===== CREATE SAMPLE SERVICE REQUESTS =====
  console.log('📋 Creating sample service requests...');

  const clients = await prisma.clientProfile.findMany();

  // Request 1: Petrobras - Spools Inox Offshore
  const petrobrasClient = clients.find(c => c.companyName === 'Petrobras');
  if (petrobrasClient) {
    await prisma.serviceRequest.create({
      data: {
        clientId: petrobrasClient.id,
        category: 'PIPE_FABRICATION',
        title: 'Fabricação Spools Inox 316L 2-12" - Sistema Injeção FPSO Sepetiba',
        description: 'Necessidade de fabricação de 150 spools em aço inoxidável 316/316L (schedule 40/80) para sistema de injeção de químicos do FPSO Sepetiba. Diâmetros 2" a 12". Inclui: corte orbital, chanfro J, montagem em gabarito, soldagem TIG raiz (GTAW) + enchimento (GTAW/SMAW), alívio de tensão 595°C/1h, inspeção 100% VT + 25% PT + 10% UT Phased Array, dimensional, jateamento SA 2.5, pintura epóxi 300µm. Embalagem para embarque offshore (caixas madeira tratada). Documentação: WPS/PQR/PQR, ITP, certificado material 3.1, relatório NR13, rastreabilidade heat number. Prazo: 60 dias. Local: Macaé/RJ ou oficina própria com mobilização.',
        processes: ['GTAW', 'SMAW'],
        materials: ['316/316L'],
        positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'INCLINED_5G', 'INCLINED_6G'],
        thicknessMin: 3,
        thicknessMax: 20,
        diameterMin: 50,
        diameterMax: 300,
        quantity: 150,
        unit: 'spools',
        address: {
          cep: '27930-000',
          logradouro: 'Base de Macaé',
          numero: 's/n',
          bairro: 'Imboassica',
          cidade: 'Macaé',
          uf: 'RJ',
          lat: -22.3708,
          lng: -41.7869,
        },
        isRemote: false,
        travelRequired: true,
        budgetMin: 450000.00,
        budgetMax: 750000.00,
        urgency: 'HIGH',
        startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        durationDays: 60,
        requiredCerts: ['AWS_CWI', 'ASME_IX', 'PETROBRAS_QUAL'],
        requiredDocs: ['CERTIFICADO_SOLDADOR', 'ASME_IX_PQR', 'PETROBRAS_HABILITACAO', 'EXAME_MEDICO_ASO', 'EXAME_TOXICOLOGICO'],
        weldStandards: ['ASME B31.3', 'ASME IX', 'Petrobras N-1988', 'ISO 15614'],
        inspectionReq: true,
        ndtRequired: true,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        timeline: {
          create: [
            { type: 'REQUEST_CREATED', title: 'Pedido criado', description: 'Pedido criado pelo cliente Petrobras', actorId: petrobrasClient.userId, actorRole: 'CLIENT' },
            { type: 'REQUEST_PUBLISHED', title: 'Pedido publicado', description: 'Pedido publicado e disponível para matchmaking', actorId: petrobrasClient.userId, actorRole: 'CLIENT' },
          ],
        },
      },
    });
  }

  // Request 2: MODEC - Vaso Pressão Offshore
  const modecClient = clients.find(c => c.companyName === 'MODEC');
  if (modecClient) {
    await prisma.serviceRequest.create({
      data: {
        clientId: modecClient.id,
        category: 'PRESSURE_VESSEL_FAB',
        title: 'Fabricação Vaso Separador Bifásico 3000mm x 8000mm - ASME VIII Div 1',
        description: 'Fabricação de vaso separador bifásico para FPSO Almirante Barroso. Dimensões: ID 3000mm, comprimento 8000mm, espessura corpo 25mm, cabeçotes elípticos 22mm. Material: A516 Gr.70 (corpo), A516 Gr.70 (cabeçotes), A105 (bocais). Bocais: 12" entrada, 10" saída gás, 8" saída óleo, 6" água, 4" dreno, 2" instrumentação. Internos: deflector entrada, separador ciclônico, peneira desempoeiradora, controlador nível. Ensaios: hidrostático 1.3x PMA, VT 100%, PT 100% soldas topo/circunferenciais, UT 100% juntas longo, MT bocais, impacto Charpy -29°C. Certificação ASME U-Stamp via parceiro. NR13 completo. Prazo: 90 dias.',
        processes: ['SAW', 'SMAW', 'FCAW', 'GTAW'],
        materials: ['A516 Gr.70', 'A105'],
        positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G'],
        thicknessMin: 6,
        thicknessMax: 50,
        address: {
          cep: '28905-000',
          logradouro: 'Estaleiro MODEC',
          numero: 's/n',
          bairro: 'Imboassica',
          cidade: 'Macaé',
          uf: 'RJ',
          lat: -22.3708,
          lng: -41.7869,
        },
        isRemote: false,
        travelRequired: true,
        budgetMin: 800000.00,
        budgetMax: 1200000.00,
        urgency: 'NORMAL',
        startDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
        durationDays: 90,
        requiredCerts: ['ASME_IX', 'NR13', 'PETROBRAS_QUAL'],
        requiredDocs: ['QUALIFICACAO_EMPRESA', 'ASME_IX_PQR', 'NR13_CERT', 'ASME_U_STAMP'],
        weldStandards: ['ASME VIII Div 1', 'ASME IX', 'ASME V', 'Petrobras N-1988', 'NR13'],
        inspectionReq: true,
        ndtRequired: true,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        timeline: {
          create: [
            { type: 'REQUEST_CREATED', title: 'Pedido criado', description: 'Pedido criado pelo cliente MODEC', actorId: modecClient.userId, actorRole: 'CLIENT' },
            { type: 'REQUEST_PUBLISHED', title: 'Pedido publicado', description: 'Pedido publicado e disponível para matchmaking', actorId: modecClient.userId, actorRole: 'CLIENT' },
          ],
        },
      },
    });
  }

  // Request 3: Vallourec - Inspeção CWI
  const vallourecClient = clients.find(c => c.companyName === 'Vallourec');
  if (vallourecClient) {
    await prisma.serviceRequest.create({
      data: {
        clientId: vallourecClient.id,
        category: 'CWI_INSPECTION',
        title: 'Inspeção CWI Qualificação Soldadores - Tubos API 5CT L80/9Cr/13Cr',
        description: 'Qualificação de 20 soldadores para soldagem de tubos de revestimento (casing) e tubulação (tubing) graus L80, 9Cr, 13Cr. Processos: GTAW raiz + SMAW enchimento. Posições: 5G e 6G. Diâmetros: 4.5" a 9.625". Espessuras: 8.94mm a 13.84mm. Conforme API 1104, ISO 15614, Vallourec VSB-001. Inclui: preparação juntas, supervisão soldagem, inspeção VT 100%, ensaios destrutivos (tração, dobra, macro, dureza), relatório PQR. Local: Jeceaba/MG ou oficina parceira.',
        processes: ['GTAW', 'SMAW'],
        materials: ['L80', '9Cr', '13Cr'],
        positions: ['INCLINED_5G', 'INCLINED_6G'],
        thicknessMin: 8,
        thicknessMax: 15,
        diameterMin: 114,
        diameterMax: 244,
        quantity: 20,
        unit: 'soldadores',
        address: {
          cep: '35498-000',
          logradouro: 'Usina Jeceaba',
          numero: 's/n',
          bairro: 'Zona Rural',
          cidade: 'Jeceaba',
          uf: 'MG',
          lat: -20.508,
          lng: -43.978,
        },
        isRemote: false,
        travelRequired: true,
        budgetMin: 80000.00,
        budgetMax: 150000.00,
        urgency: 'NORMAL',
        startDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        durationDays: 30,
        requiredCerts: ['AWS_CWI'],
        requiredDocs: ['CERTIFICADO_CURSO', 'ART_CREA'],
        weldStandards: ['API 1104', 'ISO 15614', 'Vallourec VSB-001'],
        inspectionReq: true,
        ndtRequired: false,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        timeline: {
          create: [
            { type: 'REQUEST_CREATED', title: 'Pedido criado', description: 'Pedido criado pelo cliente Vallourec', actorId: vallourecClient.userId, actorRole: 'CLIENT' },
            { type: 'REQUEST_PUBLISHED', title: 'Pedido publicado', description: 'Pedido publicado e disponível para matchmaking', actorId: vallourecClient.userId, actorRole: 'CLIENT' },
          ],
        },
      },
    });
  }

  // Request 4: WPS/PQR Development
  if (petrobrasClient) {
    await prisma.serviceRequest.create({
      data: {
        clientId: petrobrasClient.id,
        category: 'WPS_PQR_DEVELOPMENT',
        title: 'Desenvolvimento WPS/PQR Duplex 2205 / Super Duplex 2507 - Sistema Subsea',
        description: 'Desenvolvimento e qualificação de WPS/PQR para soldagem de aços duplex (UNS S32205) e super duplex (UNS S32750) para sistemas subsea (manifolds, jumpers, PLETs). Processos: GTAW raiz + GTAW/SMAW enchimento. Espessuras: 6mm a 40mm. Diâmetros: 4" a 16". Requisitos: dureza < 310 HV, ferrita 30-60 FN, impacto -40°C > 27J, CORROSÃO ASTM G48 A/B. Conforme ISO 15614, ASME IX, DNV-OS-F101, Equinor/Shell/Petrobras specs. Inclui: WPS preliminar, PQR executado em laboratório acreditado, ensaios completos, WPS final, relatório técnico PT/EN.',
        processes: ['GTAW', 'SMAW'],
        materials: ['2205', '2507'],
        positions: ['FLAT_1G', 'HORIZONTAL_2G', 'VERTICAL_3G', 'OVERHEAD_4G', 'INCLINED_5G', 'INCLINED_6G'],
        thicknessMin: 6,
        thicknessMax: 40,
        diameterMin: 100,
        diameterMax: 400,
        address: {
          cep: '20031-170',
          logradouro: 'Edifício Sede Petrobras',
          numero: '65',
          bairro: 'Centro',
          cidade: 'Rio de Janeiro',
          uf: 'RJ',
          lat: -22.9068,
          lng: -43.1729,
        },
        isRemote: true,
        travelRequired: false,
        budgetMin: 50000.00,
        budgetMax: 100000.00,
        urgency: 'NORMAL',
        startDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        durationDays: 45,
        requiredCerts: ['AWS_CWEng', 'ASME_IX'],
        requiredDocs: ['CERTIFICADO_CURSO', 'ART_CREA'],
        weldStandards: ['ASME IX', 'ISO 15614', 'DNV-OS-F101', 'API RP 2RD'],
        inspectionReq: true,
        ndtRequired: false,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        timeline: {
          create: [
            { type: 'REQUEST_CREATED', title: 'Pedido criado', description: 'Pedido criado pelo cliente Petrobras', actorId: petrobrasClient.userId, actorRole: 'CLIENT' },
            { type: 'REQUEST_PUBLISHED', title: 'Pedido publicado', description: 'Pedido publicado e disponível para matchmaking', actorId: petrobrasClient.userId, actorRole: 'CLIENT' },
          ],
        },
      },
    });
  }

  console.log('✅ Created sample service requests');

  // ===== COIN PACKAGES (as reference data in transactions) =====
  console.log('💰 Setting up coin packages reference...');
  // This would typically be in a config table, but we'll document here
  const coinPackages = [
    { coins: 10, priceCents: 4900, bonus: 0, label: 'Iniciante' },
    { coins: 25, priceCents: 11900, bonus: 2, label: 'Popular', popular: true },
    { coins: 50, priceCents: 22900, bonus: 5, label: 'Profissional' },
    { coins: 100, priceCents: 42900, bonus: 15, label: 'Enterprise' },
    { coins: 250, priceCents: 99900, bonus: 50, label: 'Volume' },
  ];

  console.log('📦 Coin packages:', coinPackages);

  console.log('🎉 Database seed completed successfully!');
  console.log('');
  console.log('📋 Test Accounts:');
  console.log('  Admin: admin@metalhub.com.br / Test@123');
  console.log('  Client (Petrobras): compras@petrobras.com.br / Test@123');
  console.log('  Client (MODEC): engenharia@modec.com.br / Test@123');
  console.log('  Client (Vallourec): manutencao@vallourec.com.br / Test@123');
  console.log('  Pro (Roberto TIG): roberto.tig@email.com / Test@123');
  console.log('  Pro (Marcos Caldeireiro): marcos.caldeireiro@email.com / Test@123');
  console.log('  Pro (André CWI): andre.cwi@email.com / Test@123');
  console.log('  Pro (Paula WPS): paula.wps@email.com / Test@123');
  console.log('  Pro (Ricardo SAW): ricardo.saw@email.com / Test@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });