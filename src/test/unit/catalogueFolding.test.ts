import { expect } from 'chai'
import {
  elasticSchemas,
  FOLDING_ANALYZER,
  FOLDING_NORMALIZER,
  schemaUsesFolding
} from '../../components/database/ElasticSchemas.js'

function fieldAt(root: Record<string, any>, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], root)
}

describe('catalogue accent folding', () => {
  const v5 = elasticSchemas.ddoSchemas.find((schema) => schema.index === 'op_ddo_v5.0.0')
  const v4 = elasticSchemas.ddoSchemas.find((schema) => schema.index === 'op_ddo_v4.1.0')
  const short = elasticSchemas.ddoSchemas.find(
    (schema) => schema.index === 'op_ddo_short'
  )

  it('defines a folding analyzer on catalogue indices', () => {
    expect(v5).to.not.equal(undefined)
    expect(schemaUsesFolding(v5)).to.equal(true)
    expect(v5.body.settings.analysis.analyzer[FOLDING_ANALYZER]).to.deep.equal({
      type: 'custom',
      tokenizer: 'standard',
      filter: ['lowercase', 'asciifolding']
    })
    expect(v5.body.settings.analysis.normalizer[FOLDING_NORMALIZER]).to.deep.equal({
      type: 'custom',
      filter: ['lowercase', 'asciifolding']
    })
  })

  it('folds searchable text and leaves identifiers exact', () => {
    const { properties } = v5.body.mappings
    const metadata = fieldAt(
      properties,
      'credentialSubject.properties.metadata.properties'
    )

    expect(metadata.name.analyzer).to.equal(FOLDING_ANALYZER)
    expect(metadata.name.fields.keyword.normalizer).to.equal(undefined)
    expect(metadata.author.analyzer).to.equal(FOLDING_ANALYZER)
    expect(metadata.description.properties.value.analyzer).to.equal(FOLDING_ANALYZER)
    expect(metadata.tags.type).to.equal('keyword')
    expect(metadata.tags.normalizer).to.equal(FOLDING_NORMALIZER)
    expect(properties.id.normalizer).to.equal(undefined)
    expect(metadata.categories.normalizer).to.equal(FOLDING_NORMALIZER)
  })

  it('keeps the marketplace service endpoint patch and folds that text', () => {
    const services = fieldAt(
      v5.body.mappings.properties,
      'credentialSubject.properties.services'
    )
    expect(services.type).to.equal('object')
    expect(services.properties.serviceEndpoint.type).to.equal('text')
    expect(services.properties.serviceEndpoint.analyzer).to.equal(FOLDING_ANALYZER)
    expect(services.properties.serviceEndpoint.fields.keyword.type).to.equal('keyword')
    expect(services.properties.serviceEndpoint.fields.keyword.normalizer).to.equal(
      undefined
    )
  })

  it('folds v4 catalogue text the same way', () => {
    expect(v4).to.not.equal(undefined)
    expect(schemaUsesFolding(v4)).to.equal(true)
    const metadata = fieldAt(v4.body.mappings.properties, 'metadata.properties')
    expect(metadata.name.analyzer).to.equal(FOLDING_ANALYZER)
    expect(metadata.description.analyzer).to.equal(FOLDING_ANALYZER)
    expect(metadata.tags.normalizer).to.equal(FOLDING_NORMALIZER)
    expect(v4.body.mappings.properties.nftAddress.normalizer).to.equal(undefined)
  })

  it('does not change the short DDO index', () => {
    expect(short).to.not.equal(undefined)
    expect(schemaUsesFolding(short)).to.equal(false)
    expect(short.body.mappings.properties.id.normalizer).to.equal(undefined)
  })
})
