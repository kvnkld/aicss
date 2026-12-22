/*
 * The world as dots, in Mercator: 480 columns from 180W to 180E and 278 rows
 * from about 80N to 57S, one dot every 0.75 degrees of longitude. Every flight
 * looks at this one map, zoomed to its own route.
 *
 * Land comes from Natural Earth (public domain). Sea and land follow each other
 * as run lengths; a run of 63 goes on after an empty one of the other kind.
 */
const COLS = 480;
const ROWS = 278;
const STEP = 0.75;
const TOP = 139.5;
const CODES = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const RUNS =
  "_AsBDNBFBOI8CCsCBM_AWEBH_A_A_AeMBUI8CBnBBCCDBL_AXL_A_A_AeMCQL9oDCBBDDI_AbI_A_A_AeOBPL9oEBBBECI_AEBVJ_A_A_AfDBVP9oLDG_AcIDB_A_A_ANEOJCLN_oKGB_AfHCC_A_A" +
  "_ANEMKDNJ_ABqL_AkHCCBB_A_A_AMFJKELJ_ADqM_AmEBF_A_A_ANFJJBPH_ADpBBM_AnCCG_A_A_ADBJFCCEIBRE_AEqBBM_ArG_A_A_ABEGHCDFFCQE_AFsDBBBEBD_AoH_A_A_FGHCEDGBRD_AG" +
  "tCDEBD_AoH_A_A_AQDCDFBEQE_AGCBtFDD_AnE_A_A_AFDLDCDOME_AGvGDD_AmC_A_A_AEBBENCCCOKI_AEvHED_A_A_A_ArBBEKCHDICBKK_AFvEDF_A_A_A_AsEGBMECCDNLDB-" +
  "uFEE_AqD_A_A6CECHBSCDDCIHBH-uFGC_ApF_A_A2FNCSBEIQ_AEsE_AyF_A_A1FlML_AIsD_AqBGG_A_A1FaEGPJ_AItC_ADCsI_A_AyGCCFBQFDRL_ACxC_ACErIEByB_A4EBCJBGBEBBBDYM_DB" +
  "_AxFrHCG_A_ApFBBCCFDFBCBBECICBCDEDM_AB_A0FpS_A_AoGDFDDFCBBBEGFLBPGD4_AtJlCER_A_AoFDGECFJGEOBOCI3_ArJjECVhCCB_A_AHBCGDFDIDBDEo1_AqIlcfEBC_A_AFCBIDEEHHE" +
  "GFe0_ApHlefK_A_AFPHEBECHBId0_AoHjggLBB_A_ABQBCEECDCRc0BB_AlGkifKCD_A_ABCBBCIBCEEBECQexDC_AiHjjgKCG_A_ACFSDCRdz_AmGijiHGE_A_ABFUCDDBLfy_AlGjikB_A_AFBKD" +
  "fEBBCChx_AlFkh_A_AoG_AVy_AlElgCC_A_AlKeCxt_AoFmepB_A_LXCDGuv_AlFndBC_A_ApLMCFGCGEECCBCfw_AkFjgDEOCVD_A8MMDEFCHDECJcqBF_AkESBMkDMGEBBRE_A8LBCIBBDFECGDE" +
  "BMcr_AoDSCMjCOHGSC_A8KBDIEGDBBBGDEBMcs_AmEYBH1EI_A_APJBFBCCBCDECBECFEEBJCBds_AkFREJBC_ABQB_A9IBKBCBEDICCFFBHDCds_AkESFDBH_ABQF_A5IBNBEEHCCFFBGDFapBD_A" +
  "kESFDBCDC_ABOJ_A2ICNBEGFCCFFBGBHar_AlFSFDBCED_NN_AzHBPBDGFCBGFBPZs_AkFRGCBCBBEC-OIBF_AzGCTGEBDFVZCBq_AjFRFCDB_AHEBJNs_A_A_A_A_A_A_AjE_A_A_A_A_A_A_AjE_" +
  "A_A_A_A_A_A_AjcKuTJGEbTDCiCD7BBCBEhFMIC_Az1MCBcBUNJFFbTDBhEC8KxHC_AzzTaCOTHHHKBMBBRp9MlCJIB_A0ybPCCCCBKVHFKFBCBORDBn3BDKnCJIB_A0LBCDhcNHCBCCGTGBCFJDEB" +
  "DNRq3UkEFIB_A1EBEDBJahFBBCCGBBBFFTFCBBBFHEIMSCCk3VVBOGFGB_A_DLYiDXGJBGEECFHFIMVj4ZQDOGEGB_A_ABDLC_A_A_A_AKaWBGBCIDFEBC_A7CO_A_A_A_AJbUCFCBKCGBEB_A_AN_" +
  "A_A_A_AHdICHDCGBSBEB_A_AO_A_A_A_AFgGDFeDDB_A_AP_A_A_A_ADiFCEgDDB_A_AQ_A_A_A_ACjEBEhC_A_AW_A_A_A_ABjEBEgD_A_AWBB_A_A_A9YBLECCgD_A_AXBE_A_A_A5aCIFhCBC_A" +
  "_Ae_A_A_A4bDGCCBiD_A_ASCL_A_A_A3dJ_A_A7CK_A_A_A4NDNI_A_A9EF_A_A_A5NFMH_A_A9GE_A_A_A6MFMH_A_A_AEEI_ArBFGQSQWNiNFOCDC_A_A7JCJBCBC_AjCGFECLRQZKhPDPC_A_A-" +
  "c_AiDGMKSPZIjOEQD_A_A9b_AgEECDKLRPYBBGjPD_A_A_ASNDL_AfHCJBGFBESOcCjPE_A_A_ATPCGBB_AhHBSECDSN_ADOE_A_A_AVV_AjLCOFXL_ACPE_A_A_AWV_AiLCGCKDWL_ABQE_A_A_AB" +
  "BRCBU_AiRBCHHCWK_QF_A_A_ABBPZ_AiRBCIeK_QG_A_A4CFBNb_AhVIfI_ABQG_A_A2EDCNdSC_AMVKeH_ABQF_A_A2FCDMeRBED_AGWLfF_ABQF_A_A2JMdBBRBFE_AEWLhC_ACSFFD_A_ArJHDC" +
  "dCCCBMCEJ_XKGBbB_ACSGBH_A_ApJFsLDCO8WLGC_AdSJBC_A_AkBGIEuLU7WMFC_AeRG_A_AhMFGFuCBIV6VODE_AcGCIH_A_AhYEBBzFBBU7UNCF_AODMEDHHCB_A_AeYE2EY6VU_ANCOBFHK_A_" +
  "AeXF2CCDVDB3VT_AMFTGCBEBC_A_AdWJzCDCXCB3BBTU_ALFPCCGCBDDB_A_AcXIzCe-QU_ALFODDFG_A_AfXJxDg-LBDU_ALEPDDFG_A_AeYKwCi-OV_AKFODCDJ_A_AdZIvDk_ABLX_AKFNDBEJ_" +
  "A_AcZJvBmCB_ACGZ_AFDBFNDBBM_A_AbaJsCs_ABEd_ADECENBKCB_A_AdaJ_Ab_ABEd_ABFDFMDBCD_A_AjaGrBtBC_ACEd_FEEM_A_AuBCVF_AbBC_ACEf9FEEI_A_A2BCRF_Ag_ABDf9FCIE_A_" +
  "A4BCRE_Ai-Ef9FCIE_A_A4BCRD_Aj_Df8EDJD_A_A8SC_Aj_ABBf-BHGE_A_A5BCSB_Al_AdCC_AFIB_A_A7CC_A2_AdDB_AFDG_A_A7CD_A3_ASMC_AO_A_A7CD_A4_AREBHD_AL_A_A9CD_A5DB_" +
  "AKCDCBFH_AG_A_A_CC_A7_AMBFIG_ADCB_A_A_ABCC_A8_AKBGHI_AC_A_A_ADDB_A9_ARHI_AE_A_A_ABDB_A9_AQNBBC_AE_A_A-" +
  "EC_A9_AQFB_AOzDQE_AzEC_A9_ARBBBC_APrCEEOG_Ay_A_AF_AV_ARSBWEDDOG_Ay_A_AG_ANCF_ARTBWEEBOF_AzHB_A-_AMCD_AUSETGBFME_A0HC_A8_ALEC_AVNCEDSOLF_AyIE_A6_AJ_AUH" +
  "CLFEEQPKF_AxIG_A5_AJ_ATQKFEOSJF_ArCCIG_A6_AJ_ATQHCCEGMSJG_ApMCCB_A8_AJ_ATQIBDFFLGEJJFBB_AmOB_A__AH_AVPPEENDHGLH_Al_A_AP_AG_AWNKCGFCGDBDbE_AcCKOC_A-_AE" +
  "_AYMLCHCCBBEBBDfE_AbDIQC_A__AD_AYMDBHCICEEEfF_AZDCDDRC_A__AC_AYNVCFDFdH_AWKEPD_A_AB_AB_AZMVBGEDeH_AWKEPC_A_AD9_AbLSDIDFdH_AYJEND_A_AD9_AbKOBFCJCFfF_Ac" +
  "GELE_A_AD-_AeCINXDBEC_AzGFJG_A_AE9_AeBHOi_AxJEIH_A_AF7_AfCERRCKBD_AwJFEK_A_AG7_AeXdCD_AwJCGI_A_AL3_AgXh_AyPH_A_AP0_Afag_AzMCCC_A_ATy_AfeLBR_AzMD_A_AWx" +
  "_AggHEP_A1MC_A_AWw_AgiGHM_A1MB_A_AYCCq_AhlDLB_A8_A_AlCChBBBH_Ag_A_Ax_A_AmCCZBFID_Ag_AOD_Ah_A_AmCBXQD_Af_APE_Af_A_AoBCUTD_Ad_ARD_Af_A_AnDCSUD_Ab-CSE_Ad" +
  "_A_ApDCRUD_Aa_DSFEB_AV_A_AsBDQVC_AZ_ACCTJ_AV_A_AsCCQVC_AY_ADDSBBFBC_AT_A_AtCEO_Av_AEDTECO_AHCB_A_ArCEN_Av_AEDTDEO_AFDB_A_AtBEM_Au_AFEbN_ACEC_A_AyMTE_A" +
  "W_AHEbN_FC_A_AzLRCCF_AT_AIDcMdBd_A_A-LMBLD_AR_AJDbODBUGVBE_A_A_ABLJFMD_AQ_AJCaQBCTHUDB_A_A_ADMIFNE_AO_AJDYUSJS_A_AEB_AEMHEUE_AI_AJEXURLQED_A_A_AEMFFUG" +
  "_AG_AJFVVQMQEC_A_A_AHUNCGBGB_AE_AJEUWPOQTC_A_A4R_Ah_ALESYMQQSD_A_A6P_Ah_ALFObMQDBNRD_A_A9DCHDC_Ac_AMENcKSBDPPC_A_A_AFN_AZ_AODLfIXPPC_A_A_AGM_AZ_APCJhI" +
  "YPPB_A_A_AJJ_Aa_APCFkIYPPBBC_A_A_AJG_Aa_AQBCoHYCBMPB_A_A_ANFPB_AK_ARqHYCDKUB_A_A_AJDPBCC_AI_AQIChFZCEISBCB_A_A_AKDLJ_AI_AQCHhGYCFGPBDCBB_A_A_AKDKFBM_A" +
  "B_AYiEZBICWC_A_A_ANCDDDFBO__AXiDCBXCHBQBJB_A_A_AMFBCBW-_AWjCCCXCfBBC_A_A_AOCDZ-_AVnDXCdG_A_A_ASa-_AToDYBfE_A_A_ATa_SB9pCYDTCJC_A_A_AUg6NH6-BGDRE_A_A_A" +
  "eh6EFBJ5_EDEPF_A_A_Aej_AR0_ABDDEOF_A_A_Afj_ASy_ADECDNG_A_A_Aek_ASx_AFEBDLI_A_A_Adm_ARv_AIFBCJJ_A_A_Acn_ARu_AKFINDBEBDC_A_A_AMo_ARt_ALGHMDBDCEB_A_A_ANq" +
  "_AOt_ANFILTB_A_A_AGv_AKs_APFHKDCBCLE_A_A_AEx_AIr_AQIFIEDODEC_A_A-y_AHp_ASHFIEEOCCH_A_A73_ADn_AUFIBBEEEFCBDDO_A_A35_ADm_AVESCBCPOKB_A_Aq7_ACk_AXDSCCBSM" +
  "IB_A_Ar9_k_AYCrLDE_A_As9_ABj_AaDjBFMKB_A_Ao8_k_AaJiL_A_A08_k_AeHfIBE_A_A06_ACj_AlBBEBCFCSEED_A_Az6_ABk_ArBFCdDOB_A_Ak4_ADj_AsBEBfD_A_Ay3_AEk_A_A_A_A_A" +
  "I1_AFk_A5BCBLC_A_A81_AFkLB_AuHHC_A_A9y_AGlLC_AsIHC_A_A9y_AGlKD_ArIID_A_A9x_AFmKD_AlECIIE_A_A9w_AFmJE_AkPIFcB_A_Agv_AFmHG_AkRFG_A_A_t_AFlGH_AkTEGsC_A_A" +
  "Ss_AFjIH_AiXCHqB_A_AWp_AGhKH_AigqB_A_AWp_AGgLH_Ahh_A_A_ACp_AHeMG_Ahk_A_A_o_AIdNG_Aeo_A_A-o_AJdLH_AbsUB_A_Aon_AKdLG_AauVC_A_Amn_ALcLG_AZw_A_A8m_AMcLG_A" +
  "Zx_A_A7i_AQcLG_AYz_A_A6f_ATcLF_AZ0_A_A5e_AVZOE_Aa0_A_A4d_AWY_At0_A_A4d_AWY_As1_A_A3e_AWY_At0_A_A3e_AXX_At1_A_A2e_AXW_Au1_A_A2d_AZU_Aw0_A_A2c_AbT_Awz_A" +
  "_A2d_AbS_Axz_A_A2b_AdR_Azy_A_A3a_AeP_A0UBd_A_A3Z_AfP_A0QIZ_A_A3a_AfN_A2MNY_A_A3Z_AgM_A3LPDBS_A_A4Z_AhFCB_A5HUCBT_A_A4TBE_AjB_A_ACDZBBQ_A_A4V_A_A_A_AIR" +
  "eC_A_AYV_A_A_A_AGBDOgB_A_AYV_A_A_A_AKOgB_A_AXW_A_A_A_AKOhC_A_AVW_A_A_A_ALMiDBB_A_ASV_A_A_A_AODCClF_A_ASR_A_A_A_A9F_A_ATP_A_A_A_A_E_A_AUP_A_A_A_A_ABD_A" +
  "_ATQ_A_A_A_A_ABC_A_AUM_A_A_A_AcFfDBC_A_AUBBK_A_A_A_AcFfD_A_AXBBM_A_A_A_AbDfE_A_AXBBL_A_A_A_AcDeE_A_AaK_A_A_A_AeBeE_A_AaL_A_A_A_A8E_A_AaM_A_A_A_A7E_A_A" +
  "bL_A_A_A_A7F_A_AbJ_A_A_A_A8G_A_AaK_A_A_A_A8F_A_AaL_A_A_A_A_A_A_AeL_A_A_A_A_A_A_AcL_A_A_A_A_A_A_AaN_A_A_A_A_A_A_AaM_A_A_A_A_A_A_AbL_A_A4C_A_A_A_AhL_A_A" +
  "_A_A_A_A_AeI_A_A_A_A_A_A_AeI_A_A_A_A_A_A_AfI_A_A_A_A_A_A_AgHLE_A_A_A_A_A_A_AQBBHKD_A_A_A_A_A_A_ASG_A_A_A_A_A_A_AiH_A_A_A_A_A_A_AgDBD_A_A_A_A_A_A_AgI_A" +
  "_A_A_A_A_A_AhHnB_A_A_A_A_A_A4I_A_A_A_A_A_A_AhD_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_A_AG";

let land: Uint8Array | null = null;

function grid() {
  if (land) return land;
  land = new Uint8Array(COLS * ROWS);
  let at = 0;
  for (let i = 0; i < RUNS.length; i++) {
    const n = CODES.indexOf(RUNS[i]);
    if (i % 2) land.fill(1, at, at + n);
    at += n;
  }
  return land;
}

const cell = (col: number, row: number) => (row < 0 || row >= ROWS ? 0 : grid()[row * COLS + (((col % COLS) + COLS) % COLS)]);

/** How much land is around a point of the map, 0 to 1. `size` is the width of the dot's area in columns. */
function density(col: number, row: number, size: number) {
  if (size > 1) {
    const half = size / 2;
    let sum = 0;
    for (let r = -half; r < half; r++) for (let q = -half; q < half; q++) sum += cell(Math.floor(col + q + 0.5), Math.floor(row + r + 0.5));
    return sum / (size * size);
  }
  const x = Math.floor(col);
  const y = Math.floor(row);
  const fx = col - x;
  const fy = row - y;
  return (cell(x, y) * (1 - fx) + cell(x + 1, y) * fx) * (1 - fy) + (cell(x, y + 1) * (1 - fx) + cell(x + 1, y + 1) * fx) * fy;
}

/** Longitude and latitude on the map, both in degrees at the equator. North is up, so y grows to the south. */
export function project(at: { lat: number; lng: number }) {
  const lat = Math.max(-80, Math.min(84, at.lat));
  return { x: at.lng, y: (-Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI };
}

export type WorldView = {
  /** Middle of the view, from `project`. */
  x: number;
  y: number;
  /** Pixels per degree. */
  scale: number;
  width: number;
  height: number;
};

/**
 * The land in a view as one path: a line per run of dots, meant for a dashed
 * stroke with round caps. Dots keep their places on the globe; far out they
 * merge and close up they split, so they stay about the same size on screen.
 */
export function landPath({ x, y, scale, width, height }: WorldView) {
  // How many columns one dot stands for: the finest of these that keeps the dots apart.
  const size = [1 / 8, 1 / 4, 1 / 2, 1, 2, 3, 4, 6].find((n) => n * STEP * scale >= 3.2) ?? 8;
  const step = size * STEP * scale;
  const px = (col: number) => ((col * size + 0.5) * STEP - 180 - x) * scale + width / 2;
  const py = (row: number) => ((row * size + 0.5) * STEP - TOP - y) * scale + height / 2;
  const col0 = Math.floor(-px(0) / step);
  const row0 = Math.floor(-py(0) / step);
  let d = "";
  for (let r = row0; py(r) < height + step; r++) {
    let from = 0;
    let n = 0;
    for (let q = col0; ; q++) {
      const inside = px(q) < width + step;
      if (inside && density(q * size, r * size, size) >= 0.5) {
        if (!n) from = q;
        n++;
        continue;
      }
      // A hair longer than the dashes, so the last dot is never rounded away.
      if (n) d += `M${px(from).toFixed(2)} ${py(r).toFixed(2)}h${((n - 1) * step + 0.02).toFixed(2)}`;
      n = 0;
      if (!inside) break;
    }
  }
  return { d, step: Number(step.toFixed(4)) };
}
