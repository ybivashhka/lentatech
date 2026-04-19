interface Props { bondId: string; }

export function BondDetail({ bondId }: Props) {
  const bondData: Record<string, { name: string; isin: string; price: number; ytm: number }> = {
    '1': { name: 'Газпром', isin: 'RU000A0ZZYG6', price: 95.40, ytm: 11.1 },
    '2': { name: 'Сбербанк', isin: 'RU000A0JXN38', price: 98.20, ytm: 10.5 },
    '3': { name: 'ВТБ', isin: 'RU000A103X66', price: 89.80, ytm: 12.8 },
    '4': { name: 'Роснефть', isin: 'RU000A0ZZKE2', price: 92.10, ytm: 11.5 },
    '5': { name: 'ОФЗ-ПД 26243', isin: 'SU26243RMFS8', price: 87.30, ytm: 13.9 },
    '6': { name: 'ЛУКОЙЛ', isin: 'RU000A0JXS60', price: 96.30, ytm: 10.8 },
    '7': { name: 'МТС', isin: 'RU000A105DP0', price: 91.50, ytm: 12.1 },
    '8': { name: 'РЖД', isin: 'RU000A103RH2', price: 90.20, ytm: 12.5 },
  };

  const bond = bondData[bondId] || bondData['1'];

  return (
    <div style={{ padding: '20px', color: '#1a2332' }}>
      <div style={{
        borderRadius: '14px',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        padding: '24px 28px',
        marginBottom: '20px',
        boxShadow: '0 2px 4px 0 rgba(0, 0, 0, 0.03)'
      }}>
        <h2 style={{ color: '#1a2332', fontSize: '22px', fontWeight: 700, margin: '0 0 10px 0' }}>
          {bond.name}
        </h2>
        <p style={{ color: '#718096', fontSize: '12px', marginBottom: '20px', fontFamily: 'JetBrains Mono, monospace' }}>
          {bond.isin}
        </p>
        
        <div style={{ display: 'flex', gap: '32px', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#718096', fontSize: '11px', marginBottom: '4px' }}>YTM</div>
            <div style={{ color: '#48bb78', fontSize: '26px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
              {bond.ytm.toFixed(1)}%
            </div>
          </div>
          
          <div style={{ width: '1px', height: '44px', background: '#e2e8f0' }} />
          
          <div>
            <div style={{ color: '#718096', fontSize: '11px', marginBottom: '4px' }}>Цена</div>
            <div style={{ color: '#1a2332', fontSize: '22px', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
              {bond.price.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      <div style={{ 
        borderRadius: '12px',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        padding: '20px',
        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.02)'
      }}>
        <h3 style={{ color: '#1a2332', fontSize: '14px', fontWeight: 600, marginBottom: '16px' }}>
          Детальная информация
        </h3>
        <p style={{ color: '#4a5568', fontSize: '13px' }}>
          Полная версия компонента BondDetail с графиками и расчетами будет добавлена после исправления ошибок парсинга.
        </p>
      </div>
    </div>
  );
}
