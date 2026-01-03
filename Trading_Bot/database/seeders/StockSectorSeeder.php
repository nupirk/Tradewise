<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class StockSectorSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * This seeder populates sector and category data for NEPSE stocks
     */
    public function run(): void
    {
        $sectorData = $this->getNepseSectorData();

        foreach ($sectorData as $symbol => $data) {
            DB::table('stocks')->where('symbol', $symbol)->update([
                'sector' => $data['sector'],
                'category' => $data['category'],
                'sub_sector' => $data['sub_sector'] ?? null,
                'updated_at' => now(),
            ]);
        }

        $this->command->info('✅ Stock sectors updated successfully!');
        $this->command->info('Total stocks updated: ' . count($sectorData));
    }

    /**
     * NEPSE Stock Sector Mapping
     *
     * Categories:
     * - A: Commercial Banks, Development Banks, Finance, Insurance
     * - B: Hydropower, Hotels, Manufacturing
     * - C: Microfinance
     * - N: Mutual Funds, Others
     */
    private function getNepseSectorData(): array
    {
        return [
            // Commercial Banks (A)
            'NABIL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'NIB' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'SCB' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'HBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'EBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'BOKL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'NICA' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'MBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'LBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'KBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'NCCB' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'SBI' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'NBB' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'SBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'PRVU' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'PCBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'LBBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'SRBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'ADBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'MEGA' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'GBIME' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'CZBIL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'SANIMA' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'SHINE' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'MNBBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'GRDBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'KMCDB' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'MLBBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'CCBL' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Commercial Banks'],
            'BARUN' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'SINDU' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],
            'NABBC' => ['sector' => 'Banking', 'category' => 'A', 'sub_sector' => 'Development Banks'],

            // Hydropower (B)
            'UPPER' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'NHPC' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'CHCL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'AKPL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'SHPC' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'API' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'HPPL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'UMHL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'UMRH' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'RHPC' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'RADHI' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'RURU' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'SJCL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'HURJA' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'CHL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'MKHL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'NGPL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'DHPL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'PMHPL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'MHNL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'PPCL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'NHDL' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],
            'NYADI' => ['sector' => 'Hydropower', 'category' => 'B', 'sub_sector' => 'Hydropower'],

            // Life Insurance (A)
            'NLIC' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'NLG' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'SLICL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'LIC' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'LICN' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'JLI' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'SJLIC' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'GLI' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'ALICL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'PLIC' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],
            'RLI' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Life Insurance'],

            // Non-Life Insurance (A)
            'NICL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'PRIN' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'SIC' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'PICL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'LGIL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'SICL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'UICL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'EIC' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'NIL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'SIL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'HGI' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],
            'UNL' => ['sector' => 'Insurance', 'category' => 'A', 'sub_sector' => 'Non-Life Insurance'],

            // Finance Companies (A)
            'GUFL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'GFIL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'CFCL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'GMFIL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'SWBBL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'ICFC' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'EDBL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'PROFL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'GBBL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'GGFL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'MPFL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'BFIL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'SIFC' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],
            'CFIL' => ['sector' => 'Finance', 'category' => 'A', 'sub_sector' => 'Finance Companies'],

            // Microfinance (C)
            'MFIL' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'SMFDB' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'CBBL' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'VLBS' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'KLBSL' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'SLBS' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'BNHC' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'NUBL' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'SMFBS' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'SWMF' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'LLBS' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'MLBS' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],
            'NMFBS' => ['sector' => 'Microfinance', 'category' => 'C', 'sub_sector' => 'Microfinance'],

            // Hotels & Tourism (B)
            'OHL' => ['sector' => 'Hotels & Tourism', 'category' => 'B', 'sub_sector' => 'Hotels'],
            'TRHPR' => ['sector' => 'Hotels & Tourism', 'category' => 'B', 'sub_sector' => 'Hotels'],
            'SHL' => ['sector' => 'Hotels & Tourism', 'category' => 'B', 'sub_sector' => 'Hotels'],

            // Manufacturing (B)
            'NRIC' => ['sector' => 'Manufacturing', 'category' => 'B', 'sub_sector' => 'Cement'],
            'JOSHI' => ['sector' => 'Manufacturing', 'category' => 'B', 'sub_sector' => 'Hydropower Equipment'],
            'UNL' => ['sector' => 'Manufacturing', 'category' => 'B', 'sub_sector' => 'Manufacturing'],

            // Mutual Funds (N)
            'NEF' => ['sector' => 'Mutual Fund', 'category' => 'N', 'sub_sector' => 'Mutual Fund'],
            'LEMF' => ['sector' => 'Mutual Fund', 'category' => 'N', 'sub_sector' => 'Mutual Fund'],
            'NIBLPF' => ['sector' => 'Mutual Fund', 'category' => 'N', 'sub_sector' => 'Mutual Fund'],
            'NIBSF1' => ['sector' => 'Mutual Fund', 'category' => 'N', 'sub_sector' => 'Mutual Fund'],
            'SLBSF' => ['sector' => 'Mutual Fund', 'category' => 'N', 'sub_sector' => 'Mutual Fund'],
            'SMF' => ['sector' => 'Mutual Fund', 'category' => 'N', 'sub_sector' => 'Mutual Fund'],

            // Others
            'NIFRA' => ['sector' => 'Others', 'category' => 'N', 'sub_sector' => 'Infrastructure'],
            'HIDCL' => ['sector' => 'Others', 'category' => 'N', 'sub_sector' => 'Infrastructure'],
            'NICLBSL' => ['sector' => 'Others', 'category' => 'N', 'sub_sector' => 'Merchant Banking'],
        ];
    }
}
